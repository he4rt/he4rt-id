use laravel::crypt;
use laravel::db::{self, values};
use laravel::model::update;

use crate::mail::{Direction, IncomingEvent, MailEvent, MailMessage, Status, jobs::SyncMessage};

pub async fn archive_event(event: IncomingEvent) -> laravel::Result<()> {
    archive(event, false).await
}

pub async fn archive_tracked_event(event: IncomingEvent) -> laravel::Result<()> {
    if event.direction != Direction::Outbound {
        return Ok(());
    }
    archive(event, true).await
}

async fn archive(event: IncomingEvent, tracked_only: bool) -> laravel::Result<()> {
    let pending = db::transaction(async |_| {
        if let Some(transport_id) = &event.transport_id {
            super::submission::correlate(&event, transport_id).await?;
        }
        if !tracked_only {
            db::table("mail_messages")
                .insert_or_ignore(values! {
                    provider: event.provider,
                    external_id: &event.external_id,
                    direction: event.direction,
                    sender: &event.envelope.from,
                    recipients: event.envelope.to.join(", "),
                    subject: &event.envelope.subject,
                    status: event.kind,
                    last_event_at: event.occurred_at,
                    created_at: laravel::now(),
                })
                .await?;
        }
        let query = MailMessage::query()
            .filter(MailMessage::provider.eq(event.provider) & MailMessage::external_id.eq(&event.external_id));
        let mut message = if tracked_only {
            let Some(message) = query
                .filter(MailMessage::transport_id.is_not_null())
                .lock_for_update()
                .first()
                .await?
            else {
                return Ok(None);
            };
            message
        } else {
            query.lock_for_update().first_or_fail().await?
        };
        if message.direction != event.direction {
            return Err(laravel::Error::msg("inconsistent mail direction"));
        }
        let inserted = db::table("mail_events")
            .insert_or_ignore(values! {
                message_id: message.id,
                provider: event.provider,
                event_id: &event.event_id,
                kind: event.kind,
                occurred_at: event.occurred_at,
                payload: crypt::encrypt((message.id, &event.event_id, &event.detail, &event.payload))?,
            })
            .await?;
        if inserted == 0 {
            let previous = MailEvent::query()
                .filter(MailEvent::provider.eq(event.provider) & MailEvent::event_id.eq(&event.event_id))
                .first_or_fail()
                .await?;
            if previous.message_id != message.id {
                return Err(laravel::Error::msg("inconsistent mail event identifier"));
            }
        } else if event.kind != Status::Unknown
            && (matches!(message.status, Status::Unknown | Status::Pending)
                || (event.kind != Status::Accepted
                    && (message.status == Status::Accepted
                        || (event.occurred_at, event.kind) > (message.last_event_at, message.status))))
        {
            update!(message {
                status: event.kind,
                last_event_at: event.occurred_at
            })
            .await?;
        }
        Ok((message.synced_at.is_none() && message.provider_id().is_some()).then_some(message.id))
    })
    .await?;

    // A retried webhook can recover a failed enqueue without duplicating an event.
    if let Some(message_id) = pending {
        SyncMessage { message_id }.dispatch().await?;
    }
    Ok(())
}

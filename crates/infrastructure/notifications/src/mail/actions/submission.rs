use laravel::crypt;
use laravel::db::{self, values};
use laravel::mail::{Address, Email};
use laravel::model::update;

use super::{
    archive_event,
    store_attachment::store_attachment,
    sync_message::{mark_synced, save_content},
};
use crate::mail::{Attachment, Content, Direction, Envelope, IncomingEvent, MailEvent, MailMessage, Status, queries};

fn addresses(list: &[Address]) -> Vec<String> {
    list.iter().map(ToString::to_string).collect()
}

pub(crate) async fn prepare(provider: &'static str, email: &Email) -> laravel::Result<MailMessage> {
    db::table("mail_messages")
        .insert_or_ignore(values! {
            provider: provider,
            transport_id: email.id(),
            external_id: format!("local:{}", email.id()),
            direction: Direction::Outbound,
            sender: email.from().to_string(),
            recipients: addresses(email.to()).join(", "),
            subject: email.subject(),
            status: Status::Pending,
            last_event_at: laravel::now(),
            created_at: laravel::now(),
        })
        .await?;
    let message = MailMessage::query()
        .filter(MailMessage::provider.eq(provider) & MailMessage::transport_id.eq(email.id()))
        .first_or_fail()
        .await?;
    if message.status != Status::Pending || message.synced_at.is_some() {
        return Ok(message);
    }
    // Only the provider can safely resolve hosted templates and URL attachments.
    if (email.html().is_none() && email.text().is_none()) || email.attachments().iter().any(|a| a.url().is_some()) {
        return Ok(message);
    }

    let mut content = Content {
        envelope: Envelope {
            from: email.from().to_string(),
            to: addresses(email.to()),
            subject: email.subject().into(),
            cc: addresses(email.cc()),
            bcc: addresses(email.bcc()),
            reply_to: addresses(email.reply_to()),
        },
        html: email.html().map(str::to_owned),
        text: email.text().map(str::to_owned),
        tags: email.tags().to_vec(),
        headers: email.headers().to_vec(),
        ..Default::default()
    };
    let stored = queries::attachments(&message).await?;
    for (index, file) in email.attachments().iter().enumerate() {
        let bytes = file.bytes().await?;
        let attachment = Attachment {
            id: format!("local-{index}"),
            filename: file.file_name().to_owned(),
            content_type: file.mime_type().into(),
            size: bytes.len() as u64,
            content_id: file.content_id().map(str::to_owned),
        };
        if !stored.contains_key(&attachment.id) {
            store_attachment(message.id, &attachment, bytes.to_vec()).await?;
        }
        content.attachments.push(attachment);
    }
    save_content(message.id, &content).await?;
    mark_synced(message.id).await?;
    Ok(message)
}

pub(crate) async fn record_result(
    provider: &'static str,
    message: &MailMessage,
    transport_id: &str,
    external_id: Option<&str>,
) -> laravel::Result<()> {
    archive_event(IncomingEvent {
        provider,
        event_id: format!("transport:{transport_id}"),
        transport_id: Some(transport_id.to_owned()),
        external_id: external_id.unwrap_or(&message.external_id).to_owned(),
        direction: Direction::Outbound,
        envelope: Envelope::default(),
        kind: if external_id.is_some() {
            Status::Accepted
        } else {
            Status::Failed
        },
        occurred_at: laravel::now().timestamp(),
        detail: None,
        payload: "{}".into(),
    })
    .await
}

pub(super) async fn correlate(event: &IncomingEvent, transport_id: &str) -> laravel::Result<()> {
    if event.direction != Direction::Outbound {
        return Ok(());
    }
    let Some(mut local) = MailMessage::query()
        .filter(MailMessage::provider.eq(event.provider) & MailMessage::transport_id.eq(transport_id))
        .lock_for_update()
        .first()
        .await?
    else {
        return Ok(());
    };
    if local.status != Status::Pending || local.external_id == event.external_id {
        return Ok(());
    }
    let remote = MailMessage::query()
        .filter(MailMessage::provider.eq(event.provider) & MailMessage::external_id.eq(&event.external_id))
        .lock_for_update()
        .first()
        .await?;
    if let Some(mut remote) = remote {
        // Only a direct provider acknowledgment can merge an untagged early delivery.
        if event.kind != Status::Accepted {
            return Ok(());
        }
        if remote.direction != Direction::Outbound || remote.transport_id.is_some() {
            return Err(laravel::Error::msg("inconsistent provider receipt"));
        }
        if local.synced_at.is_none() {
            MailMessage::query()
                .filter(MailMessage::id.eq(local.id))
                .delete()
                .await?;
            return update!(remote {
                transport_id: Some(transport_id.to_owned())
            })
            .await;
        }
        move_receipts(remote.id, local.id).await?;
        MailMessage::query()
            .filter(MailMessage::id.eq(remote.id))
            .delete()
            .await?;
        update!(local {
            status: remote.status,
            last_event_at: remote.last_event_at,
            external_id: &event.external_id,
        })
        .await?;
    } else {
        update!(local {
            external_id: &event.external_id
        })
        .await?;
    }
    Ok(())
}

async fn move_receipts(from: u64, to: u64) -> laravel::Result<()> {
    let receipts = MailEvent::query().filter(MailEvent::message_id.eq(from)).get().await?;
    for mut receipt in receipts {
        let (detail, original) = receipt.decode()?;
        let payload = crypt::encrypt((to, &receipt.event_id, detail, original))?;
        update!(receipt {
            message_id: to,
            payload: payload
        })
        .await?;
    }
    Ok(())
}

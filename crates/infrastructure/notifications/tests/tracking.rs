use std::sync::atomic::{AtomicUsize, Ordering};

use laravel::mail::{self, Email, Message, SentMessage, Transport};
use laravel::testing::prelude::*;
use notifications::mail::{
    Direction, Envelope, IncomingEvent, MailEvent, MailMessage, Status, TrackingTransport, actions,
    contracts::ProviderRefusal, queries,
};

struct EarlyReceipt {
    tagged: bool,
    calls: AtomicUsize,
}

impl Transport for EarlyReceipt {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        assert_eq!(self.calls.fetch_add(1, Ordering::SeqCst), 0);
        let pending = MailMessage::query().first_or_fail().await?;
        assert_eq!(pending.status, Status::Pending);
        assert_eq!(
            queries::content(&pending).await?.unwrap().text.as_deref(),
            Some("Exemplo")
        );
        actions::archive_event(IncomingEvent {
            provider: "test",
            event_id: "first".into(),
            transport_id: self.tagged.then(|| email.id().to_owned()),
            external_id: "provider-id".into(),
            direction: Direction::Outbound,
            envelope: Envelope::default(),
            kind: Status::Delivered,
            occurred_at: laravel::now().timestamp(),
            detail: Some("early".into()),
            payload: "raw".into(),
        })
        .await?;
        Ok(SentMessage::new("provider-id"))
    }
}

async fn assert_early_event(app: Application, tagged: bool) -> laravel::Result<()> {
    let _queue = laravel::queue::fake();
    let mailer = TrackingTransport::new(
        "test",
        EarlyReceipt {
            tagged,
            calls: AtomicUsize::default(),
        },
    );
    let email = mail::render(Message::new().to("reader@example.org").text("Exemplo"))?;
    for _ in 0..2 {
        assert_eq!(mailer.send(&email).await?.id(), Some("provider-id"));
    }
    app.assert_database_count("mail_messages", 1).await;
    app.assert_database_count("mail_contents", 1).await;
    app.assert_database_count("mail_events", 2).await;
    let record = MailMessage::query().first_or_fail().await?;
    assert_eq!(record.status, Status::Delivered);
    let receipt = MailEvent::query()
        .filter(MailEvent::event_id.eq("first"))
        .first_or_fail()
        .await?;
    assert_eq!(receipt.message_id, record.id);
    assert_eq!(receipt.decode()?, (Some("early".into()), "raw".into()));
    Ok(())
}

#[laravel::test]
async fn a_tagged_early_receipt_survives_the_later_api_response(app: Application) -> laravel::Result<()> {
    assert_early_event(app, true).await
}

#[laravel::test]
async fn a_receipt_without_tags_is_matched_on_provider_confirmation(app: Application) -> laravel::Result<()> {
    assert_early_event(app, false).await
}

struct Retry(AtomicUsize);

impl Transport for Retry {
    async fn send(&self, _: &Email) -> laravel::Result<SentMessage> {
        match self.0.fetch_add(1, Ordering::SeqCst) {
            0 => Err(laravel::Error::msg("temporary outage")),
            1 => Err(ProviderRefusal.into()),
            _ => panic!("a permanent refusal must not cause another send"),
        }
    }
}

#[laravel::test]
async fn a_retry_reuses_the_original_archive_and_stops_after_a_definitive_refusal(
    app: Application,
) -> laravel::Result<()> {
    let email = mail::render(Message::new().to("user@example.org").text("Exemplo"))?;
    let mailer = TrackingTransport::new("test", Retry(AtomicUsize::default()));
    for state in [Status::Pending, Status::Failed, Status::Failed] {
        let error = mailer.send(&email).await.unwrap_err();
        assert_eq!(error.is::<laravel::queue::Refused>(), state == Status::Failed);
        assert_eq!(MailMessage::query().first_or_fail().await?.status, state);
    }
    app.assert_database_count("mail_messages", 1).await;
    app.assert_database_count("mail_contents", 1).await;
    app.assert_database_count("mail_events", 1).await;
    Ok(())
}

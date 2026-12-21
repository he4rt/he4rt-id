use std::sync::Arc;

use async_trait::async_trait;
use laravel::queue;
use laravel::testing::prelude::*;
use notifications::mail::{
    Content, Direction, Envelope, IncomingEvent, MailMessage, Status, actions, contracts::MailProvider,
    jobs::SyncMessage, queries,
};

struct TestMail;

#[async_trait]
impl MailProvider for TestMail {
    fn name(&self) -> &'static str {
        "test-provider"
    }
    async fn fetch(&self, _: Direction, _: &str) -> laravel::Result<Content> {
        Ok(Content {
            text: Some("plaintext".into()),
            ..Default::default()
        })
    }
    async fn attachment_url(&self, _: Direction, _: &str, _: &str) -> laravel::Result<String> {
        unreachable!()
    }
}

fn event(provider: &'static str) -> IncomingEvent {
    IncomingEvent {
        provider,
        external_id: "message".into(),
        event_id: "event".into(),
        direction: Direction::Outbound,
        kind: Status::Sent,
        occurred_at: laravel::now().timestamp(),
        envelope: Envelope::default(),
        detail: None,
        payload: "private".into(),
    }
}

#[laravel::test]
async fn providers_have_independent_ids_and_a_retry_does_not_duplicate_content(
    app: Application,
) -> laravel::Result<()> {
    app.swap_as(Arc::new(TestMail) as Arc<dyn MailProvider>);
    let events = laravel::event::fake();
    let queue = queue::fake();
    actions::archive_event(event("another")).await?;
    actions::archive_event(event("test-provider")).await?;
    queue.assert_pushed_times::<SyncMessage>(2);
    app.assert_database_count("mail_events", 2).await;
    let other = MailMessage::query()
        .filter(MailMessage::provider.eq("another"))
        .first_or_fail()
        .await?;
    assert!(actions::sync_message(other.id).await.is_err());
    let message = MailMessage::query()
        .filter(MailMessage::provider.eq("test-provider"))
        .first_or_fail()
        .await?;
    for _ in 0..2 {
        app.job(SyncMessage { message_id: message.id }).await.assert_succeeded();
    }
    events.assert_dispatched_times::<notifications::mail::events::MessageArchived>(1);
    app.assert_database_count("mail_contents", 1).await;
    assert_eq!(
        queries::content(&message).await?.unwrap().text.as_deref(),
        Some("plaintext")
    );
    app.travel(31.days());
    actions::prune_archive(0).await?;
    app.assert_database_count("mail_messages", 2).await;
    actions::prune_archive(30).await?;
    for table in ["mail_events", "mail_contents", "mail_messages"] {
        app.assert_database_count(table, 0).await;
    }
    Ok(())
}

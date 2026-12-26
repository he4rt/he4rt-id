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
    async fn download(&self, _: Direction, _: &str, _: &notifications::mail::Attachment) -> laravel::Result<Vec<u8>> {
        unreachable!()
    }
}

fn event(provider: &'static str) -> IncomingEvent {
    IncomingEvent {
        provider,
        external_id: "message".into(),
        transport_id: None,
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

#[derive(Default)]
struct PartialDownload {
    calls: std::sync::Mutex<Vec<String>>,
}

#[async_trait]
impl MailProvider for PartialDownload {
    fn name(&self) -> &'static str {
        "partial"
    }

    async fn fetch(&self, _: Direction, _: &str) -> laravel::Result<Content> {
        self.calls.lock().unwrap().push("body".into());
        Ok(Content {
            text: Some("Texto".into()),
            attachments: ["one", "two"]
                .into_iter()
                .map(|id| notifications::mail::Attachment {
                    id: id.to_owned(),
                    filename: "../../mesmo.pdf".into(),
                    content_type: "application/pdf".into(),
                    size: 3,
                    content_id: None,
                })
                .collect(),
            ..Default::default()
        })
    }
    async fn download(
        &self,
        _: Direction,
        _: &str,
        file: &notifications::mail::Attachment,
    ) -> laravel::Result<Vec<u8>> {
        let mut calls = self.calls.lock().unwrap();
        calls.push(file.id.clone());
        if calls.len() == 3 {
            return Ok(b"xx".to_vec());
        }
        Ok(file.id.as_bytes().to_vec())
    }
}

fn archive_on_s3() -> Application {
    app::testing::configure()
        .with_envs([("MAIL_ATTACHMENTS_DISK", "s3")])
        .create()
}

#[laravel::test(app = archive_on_s3)]
async fn resumes_partial_downloads_repairs_lost_files_and_prunes_the_original_disk(
    app: Application,
) -> laravel::Result<()> {
    let disk = laravel::storage::fake("s3")?;
    let provider = Arc::new(PartialDownload::default());
    app.swap_as(provider.clone() as Arc<dyn MailProvider>);
    let events = laravel::event::fake();
    let _queue = queue::fake();
    actions::archive_event(event("partial")).await?;
    let message = MailMessage::query().first_or_fail().await?;
    assert!(actions::sync_message(message.id).await.is_err());
    assert!(MailMessage::find_or_fail(message.id).await?.synced_at.is_none());
    app.assert_database_count("mail_contents", 1).await;
    app.assert_database_count("mail_attachments", 1).await;
    events.assert_dispatched_times::<notifications::mail::events::MessageArchived>(0);
    actions::sync_message(message.id).await?;
    actions::sync_message(message.id).await?;
    assert_eq!(*provider.calls.lock().unwrap(), ["body", "one", "two", "two"]);
    let stored = queries::attachments(&message).await?;
    assert_eq!(stored.len(), 2);
    assert_ne!(stored["one"].object_key, stored["two"].object_key);
    for (name, file) in &stored {
        assert_eq!(file.disk, "s3");
        assert!(!file.object_key.contains("mesmo"));
        assert_eq!(
            laravel::storage::disk("s3")?.get(&file.object_key).await?.as_ref(),
            name.as_bytes()
        );
    }
    let path = &stored["one"].object_key;
    laravel::storage::disk("s3")?.delete(path).await?;
    assert_eq!(queries::attachments(&message).await?.len(), 1);
    let queue = queue::fake();
    for count in [1, 0] {
        app.command("mail:archive-attachments")
            .await
            .assert_successful()
            .assert_error_output_contains(&format!("adicionadas à fila: {count}"));
    }
    queue.assert_pushed_times::<SyncMessage>(1);
    actions::sync_message(message.id).await?;
    disk.assert_exists(path).await;
    assert_eq!(*provider.calls.lock().unwrap(), ["body", "one", "two", "two", "one"]);
    app.assert_database_count("mail_attachments", 2).await;
    events.assert_dispatched_times::<notifications::mail::events::MessageArchived>(1);
    app.travel(31.days());
    actions::prune_archive(0).await?;
    disk.assert_exists(path).await;
    actions::prune_archive(30).await?;
    for file in stored.values() {
        disk.assert_missing(&file.object_key).await;
    }
    app.assert_database_count("mail_attachments", 0).await;
    Ok(())
}

#[laravel::test]
async fn pruning_keeps_only_failed_paths_and_retries_them_on_the_original_disk(
    app: Application,
) -> laravel::Result<()> {
    use laravel::{db, storage};
    let archive = storage::fake("s3")?;
    let local = storage::fake("local")?;
    let disk = storage::disk("s3")?;
    // The fake disk rejects a directory when asked to delete it as a file.
    disk.make_directory("locked").await?;
    disk.put("ready", "attachment").await?;
    storage::disk("local")?.put("older", "attachment").await?;
    for (disk, key) in [("s3", "locked"), ("s3", "ready"), ("local", "older")] {
        db::table("mail_attachments")
            .insert(db::values! { attachment_id: key, disk: disk, object_key: key })
            .await?;
    }
    let error = actions::prune_archive(0).await.unwrap_err();
    assert!(error.downcast_ref::<storage::DeleteFailed>().is_some());
    archive.assert_missing("ready").await;
    local.assert_missing("older").await;
    app.assert_database_count("mail_attachments", 1).await;
    disk.delete_directory("locked").await?;
    disk.put("locked", "attachment").await?;
    actions::prune_archive(0).await?;
    archive.assert_missing("locked").await;
    app.assert_database_count("mail_attachments", 0).await;
    Ok(())
}

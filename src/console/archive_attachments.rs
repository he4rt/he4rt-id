use laravel::console::{Console, command};
use notifications::mail::{MailMessage, jobs::SyncMessage, queries};

/// Queue missing files from messages already present in the archive.
#[command("mail:archive-attachments")]
pub async fn archive_attachments(console: &mut Console) -> laravel::Result<()> {
    let mut cursor = 0_u64;
    let mut queued = 0;
    loop {
        let messages = MailMessage::query()
            .filter(MailMessage::id.gt(cursor))
            .order_by(MailMessage::id)
            .limit(100)
            .get()
            .await?;
        if messages.is_empty() {
            break;
        }
        for message in messages {
            cursor = message.id;
            if !queries::can_fetch(&message).await? {
                continue;
            }
            let Some(content) = queries::content(&message).await?.filter(|c| !c.attachments.is_empty()) else {
                continue;
            };
            let files = queries::attachments(&message).await?;
            let job = SyncMessage { message_id: message.id };
            if content.attachments.iter().any(|file| !files.contains_key(&file.id)) && job.dispatch().await?.is_some() {
                queued += 1;
            }
        }
    }
    console.info(format!("Mensagens com anexos pendentes adicionadas à fila: {queued}"));
    Ok(())
}

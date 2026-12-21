use laravel::db::{self, values};
use laravel::model::update;
use laravel::storage;

use crate::mail::{Attachment, MailAttachment, MailMessage};
use crate::provider::MailStorage;

// Reserve a single key across retries before touching the disk. A crash during upload
// leaves a pending row that the next attempt can overwrite or retention can remove.
pub(super) async fn store_attachment(message_id: u64, file: &Attachment, bytes: Vec<u8>) -> laravel::Result<()> {
    if file.size != bytes.len() as u64 {
        return Err(laravel::Error::msg("incomplete mail attachment"));
    }
    let disk = laravel::config().section::<MailStorage>().disk.clone();
    if disk == "public" || disk.trim().is_empty() {
        return Err(laravel::Error::msg("configure a private mail attachment disk"));
    }
    let stored = db::transaction(async |_| {
        if MailMessage::query().lock_for_update().find(message_id).await?.is_none() {
            return Ok(None);
        }
        db::table("mail_attachments")
            .insert_or_ignore(values! {
                message_id: message_id,
                attachment_id: &file.id,
                disk: disk,
                object_key: format!("notifications/mail/{message_id}/{}", laravel::str::uuid7()),
            })
            .await?;
        MailAttachment::query()
            .filter(MailAttachment::message_id.eq(message_id) & MailAttachment::attachment_id.eq(&file.id))
            .first()
            .await
    })
    .await?;
    let Some(mut stored) = stored else { return Ok(()) };
    let disk = storage::disk(&stored.disk)?;
    disk.put(&stored.object_key, bytes).await?;
    if !MailAttachment::query()
        .filter(MailAttachment::message_id.eq(message_id) & MailAttachment::id.eq(stored.id))
        .exists()
        .await?
    {
        // Retention can run while an object is in flight.
        disk.delete(&stored.object_key).await?;
        return Ok(());
    }
    update!(stored {
        stored_at: Some(laravel::now().timestamp())
    })
    .await
}

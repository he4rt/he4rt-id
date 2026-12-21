use laravel::storage;
use laravel::time::{Dates, ToSpan};

use crate::mail::{MailAttachment, MailMessage};

pub async fn prune_archive(days: u16) -> laravel::Result<()> {
    if days == 0 {
        return Ok(());
    }
    let before = laravel::now().minus(i64::from(days).days()).timestamp();
    MailMessage::query()
        .filter(MailMessage::created_at.lt(before))
        .delete()
        .await?;

    // The foreign key detaches the rows when the message is deleted. Failed deletes
    // retain their keys for the next run without keeping the message or its contents.
    loop {
        let files = MailAttachment::query()
            .filter(MailAttachment::message_id.is_null())
            .order_by(MailAttachment::id)
            .limit(100)
            .get()
            .await?;
        if files.is_empty() {
            return Ok(());
        }
        for file in files {
            storage::disk(&file.disk)?.delete(&file.object_key).await?;
            MailAttachment::query()
                .filter(MailAttachment::id.eq(file.id))
                .delete()
                .await?;
        }
    }
}

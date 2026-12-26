use std::collections::BTreeMap;

use laravel::storage;
use laravel::time::{Dates, ToSpan};

use crate::mail::{MailAttachment, MailMessage};

pub async fn prune_archive(days: u16) -> laravel::Result<()> {
    if days > 0 {
        let before = laravel::now().minus(i64::from(days).days()).timestamp();
        MailMessage::query()
            .filter(MailMessage::created_at.lt(before))
            .delete()
            .await?;
    }

    // The foreign key detaches the rows when the message is deleted. Failed deletes
    // retain their keys for the next run without keeping the message or its contents.
    let mut after = 0;
    let mut first_error = None;
    loop {
        let files = MailAttachment::query()
            .filter(MailAttachment::message_id.is_null() & MailAttachment::id.gt(after))
            .order_by(MailAttachment::id)
            .limit(100)
            .get()
            .await?;
        let Some(last) = files.last() else {
            return first_error.map_or(Ok(()), Err);
        };
        after = last.id;
        let mut disks = BTreeMap::<String, BTreeMap<String, u64>>::new();
        for file in files {
            disks.entry(file.disk).or_default().insert(file.object_key, file.id);
        }
        for (disk, paths) in disks {
            if let Err(error) = prune_files(&disk, paths).await {
                first_error.get_or_insert(error);
            }
        }
    }
}

async fn prune_files(disk: &str, mut paths: BTreeMap<String, u64>) -> laravel::Result<()> {
    let result = storage::disk(disk)?.delete_many(paths.keys()).await;
    if let Err(error) = &result {
        let Some(failed) = error.downcast_ref::<storage::DeleteFailed>() else {
            return result;
        };
        for (key, _) in failed.failures() {
            paths.remove(key);
        }
    }
    if !paths.is_empty() {
        MailAttachment::query()
            .filter(MailAttachment::message_id.is_null() & MailAttachment::id.is_in(paths.into_values()))
            .delete()
            .await?;
    }
    result
}

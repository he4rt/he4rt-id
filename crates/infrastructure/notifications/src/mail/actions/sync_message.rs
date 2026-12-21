use laravel::crypt;
use laravel::db::{self, values};
use laravel::model::update;

use super::store_attachment::store_attachment;
use crate::mail::{Content, MailMessage, events::MessageArchived, queries};

pub async fn sync_message(id: u64) -> laravel::Result<()> {
    let Some(message) = MailMessage::find(id).await? else {
        return Ok(());
    };
    if message.provider_id().is_none() {
        return Ok(());
    }
    let content = match queries::content(&message).await? {
        Some(content) => content,
        None => {
            let provider = queries::provider(&message).await?;
            let content = provider.fetch(message.direction, &message.external_id).await?;
            if !save_content(id, &content).await? {
                return Ok(());
            }
            content
        }
    };

    // Previously synchronized archives may have metadata but no stored objects.
    if !content.attachments.is_empty() {
        let stored = queries::attachments(&message).await?;
        for file in &content.attachments {
            if stored.contains_key(&file.id) {
                continue;
            }
            let provider = queries::provider(&message).await?;
            let bytes = provider.download(message.direction, &message.external_id, file).await?;
            store_attachment(id, file, bytes).await?;
        }
    }
    if message.synced_at.is_some() {
        return Ok(());
    }
    mark_synced(id).await
}

pub(super) async fn mark_synced(id: u64) -> laravel::Result<()> {
    let completed = db::transaction(async |_| {
        let Some(mut current) = MailMessage::query().lock_for_update().find(id).await? else {
            return Ok(false);
        };
        if current.synced_at.is_some() {
            return Ok(false);
        }
        update!(current {
            synced_at: Some(laravel::now().timestamp())
        })
        .await?;
        Ok(true)
    })
    .await?;
    if completed {
        MessageArchived { message_id: id }.dispatch().await?;
    }
    Ok(())
}

pub(super) async fn save_content(id: u64, content: &Content) -> laravel::Result<bool> {
    let encrypted = crypt::encrypt((id, content))?;
    db::transaction(async |_| {
        let Some(mut current) = MailMessage::query().lock_for_update().find(id).await? else {
            return Ok(false);
        };
        if db::table("mail_contents")
            .insert_or_ignore(values! {message_id: id, content: encrypted})
            .await?
            == 0
        {
            return Ok(false);
        }
        update!(current {
            sender: &content.envelope.from,
            recipients: content.envelope.to.join(", "),
            subject: &content.envelope.subject,
        })
        .await?;
        Ok(true)
    })
    .await
}

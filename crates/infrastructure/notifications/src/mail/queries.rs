use laravel::container::Inject;
use std::collections::BTreeMap;

use laravel::crypt;
use laravel::db::{self, col};

use crate::mail::{Attachment, Content, MailAttachment, MailMessage, contracts::MailProvider};

pub(crate) async fn provider(message: &MailMessage) -> laravel::Result<Inject<dyn MailProvider>> {
    let provider = laravel::resolve::<dyn MailProvider>().await?;
    if provider.name() != message.provider {
        return Err(laravel::Error::msg("mail provider unavailable"));
    }
    Ok(provider)
}

pub async fn content(message: &MailMessage) -> laravel::Result<Option<Content>> {
    let encrypted: Option<String> = db::table("mail_contents")
        .filter(col("message_id").eq(message.id))
        .value("content")
        .await?;
    let Some(encrypted) = encrypted else { return Ok(None) };
    let (owner, content): (u64, Content) = crypt::decrypt(&encrypted)?;
    if owner != message.id {
        return Err(laravel::Error::msg("inconsistent mail content"));
    }
    Ok(Some(content))
}

pub async fn can_fetch(message: &MailMessage) -> laravel::Result<bool> {
    let provider = laravel::resolve::<dyn MailProvider>().await?;
    Ok(message.provider_id().is_some() && provider.name() == message.provider && provider.is_configured())
}

pub async fn attachments(message: &MailMessage) -> laravel::Result<BTreeMap<String, MailAttachment>> {
    let files = MailAttachment::query()
        .filter(MailAttachment::message_id.eq(message.id) & MailAttachment::stored_at.is_not_null())
        .get()
        .await?;
    let mut stored = BTreeMap::new();
    for file in files {
        if file.available().await? {
            stored.insert(file.attachment_id.clone(), file);
        }
    }
    Ok(stored)
}

pub async fn attachment(message: &MailMessage, id: &str) -> laravel::Result<Option<(Attachment, MailAttachment)>> {
    let Some(content) = content(message).await?.filter(|content| !content.is_private()) else {
        return Ok(None);
    };
    let Some(file) = content.attachments.into_iter().find(|file| file.id == id) else {
        return Ok(None);
    };
    let stored = MailAttachment::query()
        .filter(
            MailAttachment::message_id.eq(message.id)
                & MailAttachment::attachment_id.eq(id)
                & MailAttachment::stored_at.is_not_null(),
        )
        .first()
        .await?;
    Ok(stored.map(|stored| (file, stored)))
}

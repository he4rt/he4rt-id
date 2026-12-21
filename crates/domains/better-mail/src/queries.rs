use laravel::container::Inject;

use laravel::crypt;
use laravel::db::{self, col};

use crate::{Content, MailMessage, contracts::MailProvider};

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

use laravel::crypt;
use laravel::db::{self, values};
use laravel::model::update;

use crate::mail::{MailMessage, queries};

pub async fn sync_message(id: u64) -> laravel::Result<()> {
    let Some(message) = MailMessage::find(id).await? else {
        return Ok(());
    };
    if message.synced_at.is_some() {
        return Ok(());
    }
    let provider = queries::provider(&message).await?;
    let content = provider.fetch(message.direction, &message.external_id).await?;
    let encrypted = crypt::encrypt((id, &content))?;
    let inserted = db::transaction(async |_| {
        let Some(mut current) = MailMessage::query().lock_for_update().find(id).await? else {
            return Ok(false);
        };
        if current.synced_at.is_some() {
            return Ok(false);
        }
        db::table("mail_contents")
            .insert(values! {message_id: id, content: encrypted})
            .await?;
        update!(current {
            sender: content.envelope.from,
            recipients: content.envelope.to.join(", "),
            subject: content.envelope.subject,
            synced_at: Some(laravel::now().timestamp()),
        })
        .await?;
        Ok(true)
    })
    .await?;
    if inserted {
        crate::mail::events::MessageArchived { message_id: id }
            .dispatch()
            .await?;
    }
    Ok(())
}

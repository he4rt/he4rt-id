use laravel::time::{Dates, ToSpan};

use crate::mail::MailMessage;

pub async fn prune_archive(days: u16) -> laravel::Result<()> {
    if days > 0 {
        let before = laravel::now().minus(i64::from(days).days()).timestamp();
        MailMessage::query()
            .filter(MailMessage::created_at.lt(before))
            .delete()
            .await?;
    }
    Ok(())
}

use async_trait::async_trait;

use crate::mail::{Attachment, Content, Direction};

#[async_trait]
pub trait MailProvider: Send + Sync {
    fn name(&self) -> &'static str;
    fn is_configured(&self) -> bool {
        true
    }

    async fn fetch(&self, direction: Direction, external_id: &str) -> laravel::Result<Content>;
    async fn download(
        &self,
        direction: Direction,
        external_id: &str,
        attachment: &Attachment,
    ) -> laravel::Result<Vec<u8>>;
}

/// Retrying the same read cannot fix a missing credential or denied access.
#[derive(Debug)]
pub struct ProviderRefusal;

impl std::fmt::Display for ProviderRefusal {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("mail provider denied access to the message")
    }
}

impl std::error::Error for ProviderRefusal {}

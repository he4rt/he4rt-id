use laravel::mail::{Email, SentMessage, Transport};
use laravel::queue::Refused;

use super::{Status, actions, contracts::ProviderRefusal};

/// Wrap a transport that returns a stable provider ID and honors the email ID on retries.
pub struct TrackingTransport<T> {
    provider: &'static str,
    inner: T,
}

impl<T: Transport> TrackingTransport<T> {
    pub fn new(provider: &'static str, inner: T) -> Self {
        Self { provider, inner }
    }
}

impl<T: Transport> Transport for TrackingTransport<T> {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        let message = actions::prepare(self.provider, email).await?;
        if message.status != Status::Pending {
            if message.provider_id().is_none() {
                return Err(Refused::new(ProviderRefusal.to_string()).into());
            }
            return Ok(SentMessage::new(message.external_id));
        }
        let result = self.inner.send(email).await;
        match &result {
            Ok(sent) => {
                let external_id = sent
                    .id()
                    .ok_or_else(|| laravel::Error::msg("missing delivery identifier"))?;
                actions::record_result(self.provider, &message, email.id(), Some(external_id)).await?;
            }
            Err(error) if error.downcast_ref::<ProviderRefusal>().is_some() => {
                actions::record_result(self.provider, &message, email.id(), None).await?;
                return Err(Refused::new(ProviderRefusal.to_string()).into());
            }
            _ => {}
        }
        result
    }
}

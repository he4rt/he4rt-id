use laravel::model::model;
use laravel::time::Timestamp;

use crate::mail::Status;

#[model]
pub struct MailEvent {
    pub id: u64,
    pub message_id: u64,
    pub provider: String,
    pub event_id: String,
    pub kind: Status,
    pub occurred_at: Timestamp,
    #[serde(skip)]
    pub payload: String,
}

impl MailEvent {
    pub fn decode(&self) -> laravel::Result<(Option<String>, String)> {
        let (owner, event, detail, original): (u64, String, Option<String>, String) =
            laravel::crypt::decrypt(&self.payload)?;
        if owner != self.message_id || event != self.event_id {
            return Err(laravel::Error::msg("inconsistent mail event payload"));
        }
        Ok((detail, original))
    }
}

use laravel::model::model;
use laravel::time::Timestamp;

use crate::mail::{Direction, Status};

#[model]
pub struct MailMessage {
    pub id: u64,
    pub provider: String,
    pub external_id: String,
    pub transport_id: Option<String>,
    pub direction: Direction,
    pub sender: String,
    pub recipients: String,
    pub subject: String,
    pub status: Status,
    pub last_event_at: Timestamp,
    pub synced_at: Option<Timestamp>,
    pub created_at: Timestamp,
}

impl MailMessage {
    pub fn provider_id(&self) -> Option<&str> {
        if self.transport_id.is_some() && self.external_id.starts_with("local:") {
            None
        } else {
            Some(&self.external_id)
        }
    }
}

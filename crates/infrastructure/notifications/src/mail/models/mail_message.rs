use laravel::model::model;
use laravel::time::Timestamp;

use crate::mail::{Direction, Status};

#[model]
pub struct MailMessage {
    pub id: u64,
    pub provider: String,
    pub external_id: String,
    pub direction: Direction,
    pub sender: String,
    pub recipients: String,
    pub subject: String,
    pub status: Status,
    pub last_event_at: Timestamp,
    pub synced_at: Option<Timestamp>,
    pub created_at: Timestamp,
}

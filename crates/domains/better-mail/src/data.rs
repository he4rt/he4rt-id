use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::{Direction, Status};

pub struct IncomingEvent {
    pub provider: &'static str,
    pub event_id: String,
    pub external_id: String,
    pub direction: Direction,
    pub envelope: Envelope,
    pub kind: Status,
    pub occurred_at: Timestamp,
    pub detail: Option<String>,
    pub payload: String,
}

#[derive(Default, Serialize, Deserialize)]
pub struct Envelope {
    pub from: String,
    pub to: Vec<String>,
    pub subject: String,
    pub cc: Vec<String>,
    pub bcc: Vec<String>,
    pub reply_to: Vec<String>,
}

#[derive(Serialize, Deserialize)]
pub struct Attachment {
    pub id: String,
    pub filename: String,
    pub content_type: String,
    pub size: u64,
}

#[derive(Default, Serialize, Deserialize)]
pub struct Content {
    pub envelope: Envelope,
    pub text: Option<String>,
    pub html: Option<String>,
    pub attachments: Vec<Attachment>,
    pub tags: Vec<(String, String)>,
    pub headers: Vec<(String, String)>,
    pub message_id: Option<String>,
    pub authentication: Vec<(String, String)>,
}

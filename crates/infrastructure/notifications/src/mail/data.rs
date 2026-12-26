use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::mail::{Direction, Status};

pub struct IncomingEvent {
    pub provider: &'static str,
    pub event_id: String,
    pub transport_id: Option<String>,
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
    #[serde(default)]
    pub content_id: Option<String>,
}

impl Attachment {
    pub fn safe_name(&self) -> &str {
        let name = self.filename.rsplit(['/', '\\']).next().unwrap_or_default().trim();
        if matches!(name, "" | "." | "..") || name.contains(char::is_control) {
            "Anexo"
        } else {
            name
        }
    }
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

impl Content {
    pub fn is_private(&self) -> bool {
        self.tags
            .iter()
            .any(|(key, value)| key == "better_mail" && value == "private")
            || [
                "Reset your password",
                "Verify your email address",
                "Redefina sua senha",
                "Confirme seu e-mail",
            ]
            .iter()
            .any(|subject| self.envelope.subject.eq_ignore_ascii_case(subject))
            || self.text.iter().chain(&self.html).any(|body| {
                ["/reset-password/", "/verify-email/", "/email/verify/"]
                    .iter()
                    .any(|path| body.contains(path))
            })
    }

    pub fn can_resend(&self, message: &crate::mail::MailMessage) -> bool {
        message.direction == Direction::Outbound
            && !self.is_private()
            && (self.text.is_some() || self.html.is_some())
            && !matches!(
                message.status,
                Status::Pending | Status::Scheduled | Status::Suppressed | Status::Complained | Status::Unknown
            )
    }
}

pub struct TestMessage {
    pub recipient: String,
    pub subject: String,
    pub body: String,
    pub attachment: Option<laravel::mail::Attachment>,
}

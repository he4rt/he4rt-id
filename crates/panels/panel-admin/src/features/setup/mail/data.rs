use laravel::time::Timestamp;
use notifications::mail::{Content, Direction, MailMessage, Status};
use serde::Serialize;

use super::requests::ListMessages;

#[derive(Serialize)]
pub struct Label<T> {
    value: T,
    label: &'static str,
}

impl From<Direction> for Label<Direction> {
    fn from(value: Direction) -> Self {
        Self {
            value,
            label: match value {
                Direction::Inbound => "Recebido",
                Direction::Outbound => "Enviado",
            },
        }
    }
}

impl From<Status> for Label<Status> {
    fn from(value: Status) -> Self {
        let label = match value {
            Status::Pending => "Em processamento",
            Status::Accepted => "Aceito pelo provedor",
            Status::Unknown => "Outro evento",
            Status::Scheduled => "Agendado",
            Status::Sent => "Enviado",
            Status::Delayed => "Em atraso",
            Status::Delivered => "Entregue",
            Status::Opened => "Aberto",
            Status::Clicked => "Clique",
            Status::Bounced => "Devolvido",
            Status::Failed => "Falha",
            Status::Suppressed => "Suprimido",
            Status::Complained => "Marcado como spam",
            Status::Received => "Recebido",
        };
        Self { value, label }
    }
}

#[derive(Default, Serialize)]
pub struct Totals {
    pub delivered: u64,
    pub opened: u64,
    pub clicked: u64,
    pub bounced: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Directory {
    pub filters: ListMessages,
    pub totals: Totals,
    pub states: Vec<Label<Status>>,
    pub page_size: u64,
    pub total: u64,
    pub messages: Vec<Row>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Row {
    id: u64,
    direction: Label<Direction>,
    sender: String,
    recipients: String,
    subject: String,
    state: Label<Status>,
    last_event_at: Timestamp,
}

impl From<MailMessage> for Row {
    fn from(mail: MailMessage) -> Self {
        Self {
            id: mail.id,
            direction: mail.direction.into(),
            sender: mail.sender,
            recipients: mail.recipients,
            subject: mail.subject,
            state: mail.status.into(),
            last_event_at: mail.last_event_at,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub id: u64,
    pub kind: Label<Status>,
    pub detail: Option<String>,
    pub occurred_at: Timestamp,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MessagePage {
    pub message: Row,
    pub external_id: Option<String>,
    pub transport_id: Option<String>,
    pub provider: String,
    pub events: Vec<Event>,
    pub private: bool,
    pub content: Option<Body>,
    pub can_resend: bool,
    pub can_fetch: bool,
    pub mailer: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Body {
    text: Option<String>,
    html: Option<String>,
    cc: Vec<String>,
    bcc: Vec<String>,
    reply_to: Vec<String>,
    attachments: Vec<File>,
    tags: Vec<(String, String)>,
    authentication: Vec<(String, String)>,
    message_id: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct File {
    id: String,
    filename: String,
    content_type: String,
    size: u64,
    archived: bool,
}

impl Body {
    pub(super) fn new(
        value: Content,
        stored: &std::collections::BTreeMap<String, notifications::mail::MailAttachment>,
    ) -> Self {
        Self {
            text: value.text,
            html: value.html,
            cc: value.envelope.cc,
            bcc: value.envelope.bcc,
            reply_to: value.envelope.reply_to,
            attachments: value
                .attachments
                .into_iter()
                .map(|file| File {
                    archived: stored.contains_key(&file.id),
                    filename: file.safe_name().to_owned(),
                    id: file.id,
                    content_type: file.content_type,
                    size: file.size,
                })
                .collect(),
            tags: value.tags,
            authentication: value.authentication,
            message_id: value.message_id,
        }
    }
}

#[derive(Serialize)]
pub struct TestPage {
    pub recipient: String,
    pub mailer: String,
}

#[derive(Serialize)]
pub struct TemplatesPage {
    pub recipient: String,
    pub mailer: String,
    pub templates: Vec<TemplateItem>,
    pub selected: String,
    pub preview: Option<Preview>,
    pub unresolved: Vec<String>,
}

#[derive(laravel::db::FromRow, Serialize)]
pub struct Recipient {
    name: String,
    email: String,
}

#[derive(Serialize)]
pub struct TemplateItem {
    pub name: String,
    pub title: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Preview {
    pub to: Vec<String>,
    pub cc: Vec<String>,
    pub bcc: Vec<String>,
    pub reply_to: Vec<String>,
    pub variables: Vec<notifications::mail::templates::Variable>,
    pub globals: Vec<String>,
    pub subject: String,
    pub sender: String,
    pub html: Option<String>,
    pub text: Option<String>,
}

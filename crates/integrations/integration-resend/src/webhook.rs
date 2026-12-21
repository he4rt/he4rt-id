use http::HeaderMap;
use laravel::time::Timestamp;
use notifications::mail::{Direction, Envelope, IncomingEvent, Status};
use serde::Deserialize;
use standardwebhooks::Webhook;

use crate::provider::Settings;

#[derive(Debug, PartialEq)]
pub enum Rejection {
    Disabled,
    Unauthorized,
    InvalidPayload,
}

#[derive(Deserialize)]
struct Notification {
    #[serde(rename = "type")]
    kind: String,
    created_at: Timestamp,
    data: serde_json::Value,
}

#[derive(Deserialize)]
struct Email {
    email_id: String,
    from: Option<String>,
    to: Option<Vec<String>>,
    subject: Option<String>,
}

pub fn verify(headers: &HeaderMap, body: &[u8]) -> Result<Option<IncomingEvent>, Rejection> {
    let config = laravel::config();
    let secret = &config.section::<Settings>().secret;
    let webhook = Webhook::new(secret).map_err(|_| Rejection::Disabled)?;
    let mut signed = HeaderMap::new();
    for (source, target) in [
        ("svix-id", "webhook-id"),
        ("svix-timestamp", "webhook-timestamp"),
        ("svix-signature", "webhook-signature"),
    ] {
        let mut values = headers.get_all(source).iter();
        let value = values.next().ok_or(Rejection::Unauthorized)?;
        if values.next().is_some() {
            return Err(Rejection::Unauthorized);
        }
        signed.insert(target, value.clone());
    }
    webhook
        .verify_with_timestamp(body, &signed, laravel::now().timestamp().as_second())
        .map_err(|_| Rejection::Unauthorized)?;
    let id = signed["webhook-id"].to_str().map_err(|_| Rejection::Unauthorized)?;
    if id.is_empty() || id.len() > 255 {
        return Err(Rejection::InvalidPayload);
    }
    decode(id, body)
}

fn decode(id: &str, body: &[u8]) -> Result<Option<IncomingEvent>, Rejection> {
    let event: Notification = serde_json::from_slice(body).map_err(|_| Rejection::InvalidPayload)?;
    let Some(name) = event.kind.strip_prefix("email.") else {
        return Ok(None);
    };
    let detail = ["/bounce/message", "/failed/reason", "/suppressed/message"]
        .iter()
        .find_map(|path| event.data.pointer(path)?.as_str())
        .map(str::to_owned);
    let tags = event.data.get("tags");
    let tag = |name: &str| {
        let tags = tags?;
        tags.get(name).and_then(|value| value.as_str()).or_else(|| {
            tags.as_array()?
                .iter()
                .find(|tag| tag["name"] == name)?
                .get("value")?
                .as_str()
        })
    };
    let transport_id = tag("mail_id").filter(|_| name != "received").map(str::to_owned);
    if transport_id.is_some() && tag("app_env").is_some_and(|env| env != laravel::config().app.env.as_str()) {
        return Ok(None);
    }
    let email: Email = serde_json::from_value(event.data).map_err(|_| Rejection::InvalidPayload)?;
    if !crate::client::valid_id(&email.email_id) {
        return Err(Rejection::InvalidPayload);
    }
    let kind = match name {
        "sent" => Status::Sent,
        "scheduled" => Status::Scheduled,
        "delivered" => Status::Delivered,
        "delivery_delayed" => Status::Delayed,
        "bounced" => Status::Bounced,
        "complained" => Status::Complained,
        "opened" => Status::Opened,
        "clicked" => Status::Clicked,
        "failed" => Status::Failed,
        "suppressed" => Status::Suppressed,
        "received" => Status::Received,
        _ => Status::Unknown,
    };
    Ok(Some(IncomingEvent {
        provider: "resend",
        transport_id,
        event_id: id.to_owned(),
        external_id: email.email_id,
        direction: if kind == Status::Received {
            Direction::Inbound
        } else {
            Direction::Outbound
        },
        envelope: Envelope {
            from: email.from.unwrap_or_default(),
            to: email.to.unwrap_or_default(),
            subject: email.subject.unwrap_or_default(),
            ..Default::default()
        },
        kind,
        occurred_at: event.created_at,
        detail,
        payload: String::from_utf8(body.to_vec()).map_err(|_| Rejection::InvalidPayload)?,
    }))
}

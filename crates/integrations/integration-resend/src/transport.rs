use std::sync::LazyLock;

use base64::prelude::{BASE64_STANDARD, Engine};
use laravel::config::mail::Resend;
use laravel::http::client::{Client, reqwest};
use laravel::mail::{Address, Email, SentMessage, Transport, resend};
use notifications::mail::contracts::ProviderRefusal;
use serde::Deserialize;
use serde_json::{Map, Value, json};

pub(super) struct Delivery(pub Resend);

#[derive(Deserialize)]
struct Receipt {
    id: String,
}

static CLIENT: LazyLock<Client> = LazyLock::new(|| {
    Client::new().configure_transport(|client| {
        client
            .redirect(reqwest::redirect::Policy::none())
            .retry(reqwest::retry::never())
    })
});

impl Transport for Delivery {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        if self.0.key.is_empty() {
            return Err(ProviderRefusal.into());
        }
        let response = CLIENT
            .post(format!("{}/emails", self.0.endpoint.trim_end_matches('/')))
            .token(&self.0.key)
            .header("Idempotency-Key", email.id())
            .json(payload(email).await?)
            .timeout(self.0.timeout)
            .await
            .map_err(|_| laravel::Error::msg("Resend delivery request failed"))?;
        if response.client_error() && !matches!(response.status().as_u16(), 408 | 409 | 429) {
            return Err(ProviderRefusal.into());
        }
        if !response.successful() {
            return Err(laravel::Error::msg(format!(
                "Resend delivery returned status {}",
                response.status()
            )));
        }
        let receipt: Receipt = response
            .json()
            .map_err(|_| laravel::Error::msg("invalid Resend delivery receipt"))?;
        if !crate::client::valid_id(&receipt.id) {
            return Err(laravel::Error::msg("invalid Resend delivery identifier"));
        }
        Ok(SentMessage::new(receipt.id))
    }
}

async fn payload(email: &Email) -> laravel::Result<Value> {
    let addresses = |items: &[Address]| items.iter().map(ToString::to_string).collect::<Vec<_>>();
    let mut body = json!({"from":email.from().to_string(), "to":addresses(email.to())});
    for (key, list) in [("cc", email.cc()), ("bcc", email.bcc()), ("reply_to", email.reply_to())] {
        if !list.is_empty() {
            body[key] = addresses(list).into();
        }
    }
    for (key, value) in [
        ("subject", Some(email.subject()).filter(|s| !s.is_empty())),
        ("html", email.html()),
        ("text", email.text()),
    ] {
        if let Some(value) = value {
            body[key] = value.into();
        }
    }
    if !email.headers().is_empty() {
        let headers: Map<_, _> = email
            .headers()
            .iter()
            .map(|(k, v)| (k.clone(), Value::String(v.clone())))
            .collect();
        body["headers"] = headers.into();
    }
    let mut tags: Vec<_> = email
        .tags()
        .iter()
        .filter(|(name, _)| !matches!(name.as_str(), "mail_id" | "app_env"))
        .map(|(name, value)| json!({"name":name,"value":value}))
        .collect();
    tags.push(json!({"name":"mail_id","value":email.id()}));
    tags.push(json!({"name":"app_env","value":laravel::config().app.env.as_str()}));
    body["tags"] = tags.into();
    if !email.attachments().is_empty() {
        let mut attachments = Vec::new();
        for file in email.attachments() {
            let mut item = json!({"filename":file.file_name(),"content_type":file.mime_type()});
            match file.url() {
                Some(url) => item["path"] = url.into(),
                None => item["content"] = BASE64_STANDARD.encode(file.bytes().await?).into(),
            }
            if let Some(id) = file.content_id() {
                item["content_id"] = id.into();
            }
            attachments.push(item);
        }
        body["attachments"] = attachments.into();
    }
    if let Some(template) = email.option::<resend::Template>()? {
        if email.html().is_some() || email.text().is_some() {
            return Err(ProviderRefusal.into());
        }
        body["template"] = serde_json::to_value(template)?;
    }
    if let Some(topic) = email.option::<resend::Topic>()? {
        body["topic_id"] = serde_json::to_value(topic)?["id"].take();
    }
    Ok(body)
}

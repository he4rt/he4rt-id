use accounts::queries::Device;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionRow {
    handle: String,
    current: bool,
    browser: &'static str,
    platform: &'static str,
    last_activity: Timestamp,
}

impl From<Device> for SessionRow {
    fn from(device: Device) -> Self {
        let agent = device.user_agent;
        let browser = if agent.contains("Edg/") {
            "Edge"
        } else if agent.contains("Firefox/") || agent.contains("FxiOS/") {
            "Firefox"
        } else if agent.contains("Chrome/") || agent.contains("CriOS/") {
            "Chrome"
        } else if agent.contains("Safari/") {
            "Safari"
        } else {
            "Navegador"
        };
        let platform = ["Android", "iPhone", "iPad", "Windows", "Macintosh", "Linux"]
            .into_iter()
            .find(|name| agent.contains(name))
            .unwrap_or("Dispositivo desconhecido");
        Self {
            handle: device.handle,
            current: device.current,
            browser,
            platform,
            last_activity: device.last_activity,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TokenRow {
    id: i64,
    name: String,
    expires_at: Option<Timestamp>,
    last_used_at: Option<Timestamp>,
}

impl From<laravel::auth::PersonalAccessToken> for TokenRow {
    fn from(token: laravel::auth::PersonalAccessToken) -> Self {
        Self {
            id: token.id,
            name: token.name,
            expires_at: token.expires_at,
            last_used_at: token.last_used_at,
        }
    }
}

#[derive(Deserialize, Serialize)]
pub struct IssuedToken {
    pub id: i64,
    pub value: String,
}

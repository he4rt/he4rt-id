use accounts::queries::Device;
use laravel::time::Timestamp;
use serde::Serialize;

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

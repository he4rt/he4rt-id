use crate::provider::Settings;
use serde::{Deserialize, de::DeserializeOwned};
use serde_json::{Value, json};

#[derive(Deserialize)]
pub struct KeyStatus {
    pub kid: String,
    pub keys: usize,
    pub replicas: usize,
}

pub async fn keys() -> Option<KeyStatus> {
    request(json!({"command":"keys"})).await
}

pub async fn rotate(expected: &str) -> Option<KeyStatus> {
    request(json!({"command":"rotate","expected":expected})).await
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Subject {
    sub: Option<String>,
}

pub async fn subject(user_id: u64, create: bool) -> laravel::Result<Option<String>> {
    let response: Subject = request(json!({"command":"subject","user_id":user_id,"create":create}))
        .await
        .ok_or_else(unavailable)?;
    Ok(response.sub)
}

pub async fn register(client_id: &str, callback: &str, secret: &str) -> laravel::Result<()> {
    mutation(json!({"command":"register","client_id":client_id,"callback":callback,"secret":secret})).await
}

pub async fn disable(client_id: &str) -> laravel::Result<()> {
    mutation(json!({"command":"disable","client_id":client_id})).await
}

fn unavailable() -> laravel::Error {
    laravel::Error::msg("Emissor de identidade indisponível")
}

async fn mutation(payload: Value) -> laravel::Result<()> {
    #[derive(Deserialize)]
    struct Receipt {
        ok: bool,
    }
    match request::<Receipt>(payload).await {
        Some(Receipt { ok: true }) => Ok(()),
        _ => Err(unavailable()),
    }
}

async fn request<T: DeserializeOwned>(payload: Value) -> Option<T> {
    let config = laravel::config();
    let socket = &config.section::<Settings>().socket;
    if socket.is_empty() {
        return None;
    }
    let response = exchange(socket, payload.to_string()).await?;
    serde_json::from_slice(&response).ok()
}

#[cfg(unix)]
async fn exchange(socket: &str, mut body: String) -> Option<Vec<u8>> {
    use tokio::{
        io::{AsyncReadExt, AsyncWriteExt},
        net::UnixStream,
        time::{Duration, timeout},
    };
    body.push('\n');
    timeout(Duration::from_secs(12), async {
        let mut stream = UnixStream::connect(socket).await.ok()?;
        stream.write_all(body.as_bytes()).await.ok()?;
        let mut response = Vec::new();
        stream.take(65536).read_to_end(&mut response).await.ok()?;
        Some(response)
    })
    .await
    .ok()?
}

#[cfg(not(unix))]
async fn exchange(_: &str, _: String) -> Option<Vec<u8>> {
    None
}

#[derive(Deserialize)]
pub struct Directory {
    pub products: Vec<Product>,
    pub grants: Vec<String>,
    pub history: Vec<PreviousEvent>,
}

#[derive(Deserialize)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub origin: String,
    pub callback: String,
}

#[derive(Deserialize)]
pub struct PreviousEvent {
    pub id: i64,
    pub client: Option<String>,
    pub action: String,
    pub at: i64,
}

pub async fn directory(user_id: u64) -> laravel::Result<Directory> {
    request(json!({"command":"directory","user_id":user_id}))
        .await
        .ok_or_else(unavailable)
}

pub async fn revoke(user_id: u64, client_id: &str) -> laravel::Result<()> {
    mutation(json!({"command":"revoke","user_id":user_id,"client_id":client_id})).await
}

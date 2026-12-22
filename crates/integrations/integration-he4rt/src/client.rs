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
    #[serde(default)]
    pub products: Vec<Product>,
    pub versions: std::collections::BTreeMap<String, String>,
    pub grants: Vec<String>,
}

#[derive(Deserialize)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub origin: String,
    pub callback: String,
}

pub async fn directory(user_id: u64) -> laravel::Result<Directory> {
    let mut directory: Directory = request(json!({"command":"directory","user_id":user_id}))
        .await
        .ok_or_else(unavailable)?;
    directory.products = products();
    Ok(directory)
}

pub fn products() -> Vec<Product> {
    [
        ("academy", "He4rt Academy", 19101),
        ("conf", "He4rt Conf", 19102),
        ("developers", "He4rt Developers", 19103),
    ]
    .into_iter()
    .map(|(id, name, port)| {
        let origin = format!("https://{id}.he4rt.localhost:{port}");
        Product {
            id: id.into(),
            name: name.into(),
            callback: format!("{origin}/callback"),
            origin,
        }
    })
    .collect()
}

pub struct Authorization<'a> {
    pub user_id: u64,
    pub identity_version: i64,
    pub auth_time: i64,
    pub device: Option<&'a str>,
    pub attempt: &'a str,
    pub client_id: &'a str,
    pub redirect_uri: &'a str,
    pub state: &'a str,
    pub nonce: &'a str,
    pub code_challenge: &'a str,
}

pub async fn authorize(input: Authorization<'_>) -> laravel::Result<String> {
    #[derive(Deserialize)]
    struct Issued {
        location: String,
    }
    let issued: Issued = request(json!({
        "command":"authorize","user_id":input.user_id,"identity_version":input.identity_version,
        "auth_time":input.auth_time,"device":input.device,"attempt":input.attempt,
        "data":{"client_id":input.client_id,"redirect_uri":input.redirect_uri,"scope":"openid",
        "response_type":"code","state":input.state,"nonce":input.nonce,
        "code_challenge":input.code_challenge,"code_challenge_method":"S256"}
    }))
    .await
    .ok_or_else(unavailable)?;
    Ok(issued.location)
}

pub async fn token(header: &str, fields: &std::collections::BTreeMap<String, String>) -> Option<Value> {
    request(json!({"command":"token","auth":header,"data":fields})).await
}

pub async fn verify(token: &str) -> Option<Value> {
    request(json!({"command":"verify","token":token})).await
}

pub async fn check_session(id: &str, secret: &str, sub: &str, session: &str) -> Option<Value> {
    request(json!({"command":"session_check","client_id":id,"secret":secret,"sub":sub,"session":session})).await
}

//! Local TLS terminator and private process control. Account and OIDC policy live in Laravel.
mod edge;
mod keys;
mod legacy;
mod worker;

use anyhow::{Context, Result, bail, ensure};
use serde_json::{Value, json};
use std::{
    env, fs,
    os::unix::fs::PermissionsExt,
    path::{Path, PathBuf},
    sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
    },
    time::Duration,
};
use tokio::{
    io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader},
    net::{UnixListener, UnixStream},
    time::timeout,
};
use worker::Worker;

const ISSUER: &str = "https://id.he4rt.localhost:19443";
const HOST: &str = "id.he4rt.localhost:19443";
const LOCAL: &str = "http://127.0.0.1:19440";

struct Gateway {
    home: PathBuf,
    op: Worker,
    resources: [Worker; 2],
    counter: AtomicUsize,
    ring: keys::Ring,
    http: reqwest::Client,
    token: String,
    metadata: Value,
    products: Value,
}

fn secret(home: &Path, name: &str) -> Result<String> {
    let text = fs::read_to_string(home.join(format!("{name}.secret")))?;
    let value = text.trim();
    ensure!(
        value.len() == 64 && value.bytes().all(|c| c.is_ascii_hexdigit()),
        "Credencial inválida"
    );
    Ok(value.into())
}

impl Gateway {
    async fn registry(&self, path: &str, input: Value) -> Result<Value> {
        let response = self
            .http
            .post(format!("{LOCAL}/internal/identity/{path}"))
            .bearer_auth(&self.token)
            .header("host", HOST)
            .header("x-forwarded-proto", "https")
            .header("accept", "application/json")
            .header("content-type", "application/json")
            .body(input.to_string())
            .send()
            .await?;
        ensure!(response.status().is_success(), "Registro indisponível");
        Ok(serde_json::from_slice(&response.bytes().await?)?)
    }

    async fn dispatch(&self, line: &str, control: bool) -> Result<Value> {
        let mut input: Value = serde_json::from_str(line)?;
        let name = input["command"].take().as_str().context("Comando")?.to_owned();
        if control {
            return match name.as_str() {
                "status" => {
                    let mut status = self.products.clone();
                    status["issuer"] = json!(ISSUER);
                    status["passwordOnly"] = json!(self.home.join("local-password-only").exists());
                    status["kid"] = self.ring.keys()[0]["kid"].clone();
                    Ok(status)
                }
                "pending" => self.registry("pending", json!({})).await,
                "approve" => self.registry("approval", json!({"client_id":input["id"]})).await,
                "rotate" => self.registry("rotation", json!({})).await,
                _ => bail!("Operação inválida"),
            };
        }
        match name.as_str() {
            "rotate" | "keys" => {
                if name == "rotate" {
                    self.ring
                        .rotate(&self.op, &self.resources, input["expected"].as_str().context("kid")?)
                        .await?;
                }
                let keys = self.ring.keys();
                Ok(json!({"kid":keys[0]["kid"],"keys":keys.len(),"replicas":self.resources.len()}))
            }
            "verify" => {
                let i = self.counter.fetch_add(1, Ordering::Relaxed) % self.resources.len();
                self.resources[i]
                    .call(json!({"cmd":"verify","token":input["token"]}))
                    .await
            }
            "subject" | "directory" | "authorize" | "register" | "disable" | "session_check" | "token" => {
                if matches!(name.as_str(), "register" | "disable") {
                    let id = input["client_id"].as_str().context("client")?;
                    ensure!(
                        id.strip_prefix("app")
                            .is_some_and(|id| id.len() == 24 && id.bytes().all(|c| c.is_ascii_hexdigit()))
                    );
                }
                if name == "session_check" {
                    use subtle::ConstantTimeEq;
                    let client = input["client_id"].as_str().context("cliente")?;
                    ensure!(self.products.get(client).is_some());
                    let expected = secret(&self.home, client)?;
                    let supplied = input
                        .as_object_mut()
                        .context("op")?
                        .remove("secret")
                        .context("segredo")?;
                    if !bool::from(
                        expected
                            .as_bytes()
                            .ct_eq(supplied.as_str().unwrap_or_default().as_bytes()),
                    ) {
                        return Ok(json!({"error":"invalid_client"}));
                    }
                }
                input.as_object_mut().context("op")?.remove("command");
                input["cmd"] = json!(name);
                let reply = self.op.call(input).await?;
                Ok(reply)
            }
            _ => bail!("Operação inválida"),
        }
    }

    fn listen(self: &Arc<Self>, control: bool) -> Result<()> {
        let path = self.home.join(if control { "control.sock" } else { "issuer.sock" });
        if path.try_exists()? {
            fs::remove_file(&path)?;
        }
        let listener = UnixListener::bind(&path)?;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))?;
        let state = self.clone();
        tokio::spawn(async move {
            while let Ok((mut stream, _)) = listener.accept().await {
                let state = state.clone();
                tokio::spawn(async move {
                    let mut line = String::new();
                    let read = timeout(
                        Duration::from_secs(5),
                        BufReader::new((&mut stream).take(32768)).read_line(&mut line),
                    )
                    .await;
                    if !matches!(read, Ok(Ok(_))) || !line.ends_with('\n') {
                        return;
                    }
                    let response = state
                        .dispatch(&line, control)
                        .await
                        .unwrap_or_else(|_| json!({"error":"indisponível"}));
                    let _ = stream.write_all(response.to_string().as_bytes()).await;
                });
            }
            std::process::exit(1)
        });
        Ok(())
    }
}

async fn control(home: &Path, command: String) -> Result<()> {
    let mut stream = UnixStream::connect(home.join("control.sock")).await?;
    let input = json!({"command":command,"id":env::args().nth(2)});
    stream.write_all(format!("{input}\n").as_bytes()).await?;
    let mut output = Vec::new();
    stream.read_to_end(&mut output).await?;
    let data: Value = serde_json::from_slice(&output)?;
    ensure!(
        data.get("error").is_none() && data["approved"] != false,
        "Operação indisponível"
    );
    println!("{}", serde_json::to_string_pretty(&data)?);
    Ok(())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<()> {
    let home = PathBuf::from(env::var("HE4RT_HOME")?);
    if let Some(action) = env::args().nth(1) {
        return timeout(Duration::from_secs(20), control(&home, action)).await?;
    }
    let database = env::var("DATABASE_URL")?;
    let op = Worker::launch(&home, "issuer", &database)?;
    op.required(json!({"cmd":"init"})).await?;
    let resources = [
        Worker::launch(&home, "userinfo", &database)?,
        Worker::launch(&home, "userinfo", &database)?,
    ];
    let ring = keys::Ring::load(&home, &op).await?;
    let metadata = op.required(json!({"cmd":"discovery"})).await?;
    let http = reqwest::Client::builder()
        .no_proxy()
        .retry(reqwest::retry::never())
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(15))
        .build()?;
    let products = json!({"academy":"https://academy.he4rt.localhost:19101","conf":"https://conf.he4rt.localhost:19102","developers":"https://developers.he4rt.localhost:19103"});
    for (id, origin) in products.as_object().unwrap() {
        op.required(json!({"cmd":"register","client_id":id,"secret":secret(&home,id)?,
            "callback":format!("{}/callback",origin.as_str().unwrap())}))
            .await?;
    }
    let gateway = Arc::new(Gateway {
        home,
        op,
        resources,
        ring,
        metadata,
        http,
        products,
        counter: AtomicUsize::new(0),
        token: env::var("HE4RT_GATEWAY_TOKEN")?,
    });
    gateway.listen(false)?;
    legacy::import(&gateway, &database).await?;
    gateway.registry("reconcile", json!({})).await?;
    let server = edge::serve(gateway.clone()).await?;
    gateway.ring.refresh(&gateway.resources).await?;
    gateway.listen(true)?;
    server.await?
}

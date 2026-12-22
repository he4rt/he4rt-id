use super::worker::Worker;
use anyhow::{Context, Result, ensure};
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use openssl::{pkey::PKey, rsa::Rsa};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    fs,
    io::Write,
    os::unix::fs::OpenOptionsExt,
    path::{Path, PathBuf},
    sync::RwLock,
};
use tokio::sync::Mutex;
use uuid::Uuid;

#[derive(Serialize, Deserialize)]
struct SigningKey {
    kid: String,
    pem: String,
    jwk: Value,
}
#[derive(Serialize, Deserialize, Clone)]
struct PublicKey {
    until: u64,
    jwk: Value,
}
#[derive(Serialize, Deserialize)]
struct State {
    active: SigningKey,
    retired: Vec<PublicKey>,
}

fn now() -> u64 {
    jsonwebtoken::get_current_timestamp() * 1000
}

fn generate() -> Result<SigningKey> {
    let key = Rsa::generate(3072)?;
    let kid = Uuid::new_v4().to_string();
    let jwk = json!({"kid":kid,"alg":"RS256","use":"sig","kty":"RSA",
        "n":URL_SAFE_NO_PAD.encode(key.n().to_vec()),"e":URL_SAFE_NO_PAD.encode(key.e().to_vec())});
    let pem = String::from_utf8(PKey::from_rsa(key)?.private_key_to_pem_pkcs8()?)?;
    Ok(SigningKey { kid, jwk, pem })
}

fn save(path: &Path, state: &State) -> Result<()> {
    let next = path.with_extension(format!("{}.tmp", Uuid::new_v4()));
    let mut file = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .mode(0o600)
        .open(&next)?;
    file.write_all(&serde_json::to_vec(state)?)?;
    file.sync_all()?;
    fs::rename(next, path)?;
    fs::File::open(path.parent().context("Diretório")?)?.sync_all()?;
    Ok(())
}

async fn activate(worker: &Worker, key: &SigningKey) -> Result<()> {
    let actual = worker
        .required(json!({"cmd":"activate","kid":key.kid,"pem":key.pem}))
        .await?;
    for field in ["kid", "n", "e"] {
        ensure!(actual[field] == key.jwk[field], "Chave inconsistente");
    }
    Ok(())
}

pub struct Ring {
    path: PathBuf,
    published: RwLock<Vec<PublicKey>>,
    rotating: Mutex<()>,
}

impl Ring {
    pub async fn load(home: &Path, issuer: &Worker) -> Result<Self> {
        let path = home.join("signing.json");
        let state = if path.try_exists()? {
            serde_json::from_slice(&fs::read(&path)?)?
        } else {
            let state = State {
                active: generate()?,
                retired: vec![],
            };
            save(&path, &state)?;
            state
        };
        activate(issuer, &state.active).await?;
        let ring = Self {
            path,
            published: RwLock::default(),
            rotating: Mutex::new(()),
        };
        ring.publish(&state, None);
        Ok(ring)
    }
    fn publish(&self, state: &State, stage: Option<&SigningKey>) {
        let mut keys = vec![PublicKey {
            until: u64::MAX,
            jwk: state.active.jwk.clone(),
        }];
        keys.extend_from_slice(&state.retired);
        if let Some(key) = stage {
            keys.push(PublicKey {
                until: u64::MAX,
                jwk: key.jwk.clone(),
            })
        }
        *self.published.write().unwrap() = keys;
    }
    pub fn keys(&self) -> Vec<Value> {
        self.published
            .read()
            .unwrap()
            .iter()
            .filter(|k| k.until > now())
            .map(|k| k.jwk.clone())
            .collect()
    }
    pub async fn refresh(&self, resources: &[Worker]) -> Result<()> {
        for worker in resources {
            let response = worker.required(json!({"cmd":"refresh"})).await?;
            let kids = response["kids"].as_array().context("JWKS")?;
            ensure!(
                self.keys().iter().all(|k| kids.contains(&k["kid"])),
                "Propagação incompleta"
            )
        }
        Ok(())
    }
    pub async fn rotate(&self, issuer: &Worker, resources: &[Worker], expected: &str) -> Result<()> {
        let _lock = self.rotating.try_lock()?;
        let state: State = serde_json::from_slice(&fs::read(&self.path)?)?;
        ensure!(
            state.active.kid == expected && self.keys()[0]["kid"] == expected,
            "Chave alterada"
        );
        let next = tokio::task::spawn_blocking(generate).await??;
        self.publish(&state, Some(&next));
        if let Err(e) = self.refresh(resources).await {
            self.publish(&state, None);
            return Err(e);
        }
        let mut retired = state
            .retired
            .iter()
            .filter(|k| k.until > now())
            .cloned()
            .collect::<Vec<_>>();
        retired.push(PublicKey {
            until: now() + 900_000,
            jwk: state.active.jwk.clone(),
        });
        let next = State { active: next, retired };
        if let Err(e) = save(&self.path, &next) {
            self.publish(&state, None);
            return Err(e);
        }
        // Never continue issuing with uncertain key state. A restart reloads the durable generation.
        if activate(issuer, &next.active).await.is_err() {
            std::process::exit(1)
        }
        self.publish(&next, None);
        Ok(())
    }
}

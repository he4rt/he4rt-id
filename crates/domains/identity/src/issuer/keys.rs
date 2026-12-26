use authkestra_engine::TokenManager;
use aws_lc_rs::encoding::{AsDer, Pkcs8V1Der};
use aws_lc_rs::rsa::{KeyPair, KeySize};
use base64::prelude::{BASE64_STANDARD, Engine};
use laravel::model::create;
use laravel::{db, str};
use serde_json::{Value, json};

use crate::{KeyStatus, SigningKey, now};

// Tokens live for five minutes. Keep the previous key published well past that.
const RETIREMENT_SECONDS: i64 = 15 * 60;

fn pem(der: &[u8]) -> String {
    let body = BASE64_STANDARD.encode(der);
    let mut pem = String::from("-----BEGIN PRIVATE KEY-----\n");
    for line in body.as_bytes().chunks(64) {
        pem.push_str(std::str::from_utf8(line).expect("base64 is ASCII"));
        pem.push('\n');
    }
    pem.push_str("-----END PRIVATE KEY-----\n");
    pem
}

fn manager(kid: &str, private_key: &str) -> laravel::Result<TokenManager> {
    TokenManager::new_asymmetric(private_key.as_bytes(), Some(super::origin()), Some(kid.to_owned()))
        .map_err(|_| laravel::Error::msg("Chave de assinatura inválida"))
}

async fn generate() -> laravel::Result<SigningKey> {
    let failed = || laravel::Error::msg("Falha ao gerar a chave de assinatura");
    let pair = KeyPair::generate(KeySize::Rsa3072).map_err(|_| failed())?;
    let der = AsDer::<Pkcs8V1Der>::as_der(&pair).map_err(|_| failed())?;
    let private_key = pem(der.as_ref());
    let kid = str::uuid().to_string();
    let jwk = manager(&kid, &private_key)?.public_jwk().ok_or_else(failed)?;
    create!(SigningKey {
        kid,
        active: true,
        private_key,
        jwk: serde_json::to_string(&jwk)?
    })
    .await
}

async fn find_active() -> laravel::Result<Option<SigningKey>> {
    SigningKey::query().filter(SigningKey::active.eq(true)).first().await
}

/// The first request creates the key. Processes that start together agree through the unique index.
async fn active() -> laravel::Result<SigningKey> {
    if let Some(key) = find_active().await? {
        return Ok(key);
    }
    match db::transaction(async |_| generate().await).await {
        Ok(key) => Ok(key),
        Err(error) => find_active().await?.ok_or(error),
    }
}

pub(super) async fn signer() -> laravel::Result<TokenManager> {
    let key = active().await?;
    let private_key = key
        .private_key
        .as_ref()
        .ok_or_else(|| laravel::Error::msg("Chave de assinatura ausente"))?;
    manager(&key.kid, private_key)
}

async fn published() -> laravel::Result<Vec<SigningKey>> {
    let mut keys = vec![active().await?];
    keys.extend(
        SigningKey::query()
            .filter(SigningKey::retired_until.gt(now()))
            .order_by(SigningKey::id.desc())
            .get()
            .await?,
    );
    Ok(keys)
}

pub(super) async fn find(kid: &str) -> laravel::Result<Option<SigningKey>> {
    SigningKey::query()
        .filter(SigningKey::kid.eq(kid) & (SigningKey::active.eq(true) | SigningKey::retired_until.gt(now())))
        .first()
        .await
}

pub async fn jwks() -> laravel::Result<Value> {
    let keys: Vec<Value> = published()
        .await?
        .iter()
        .map(|key| serde_json::from_str(&key.jwk))
        .collect::<Result<_, _>>()?;
    Ok(json!({ "keys": keys }))
}

pub(crate) async fn status() -> laravel::Result<KeyStatus> {
    let keys = published().await?;
    Ok(KeyStatus {
        kid: keys[0].kid.clone(),
        keys: keys.len(),
    })
}

/// Replace the active key only if it is still the one the operator saw.
pub(crate) async fn rotate(expected: &str) -> laravel::Result<Option<KeyStatus>> {
    let rotated = db::transaction(async |_| {
        SigningKey::query()
            .filter(SigningKey::retired_until.le(now()))
            .delete()
            .await?;
        let retired = SigningKey::query()
            .filter(SigningKey::kid.eq(expected) & SigningKey::active.eq(true))
            .update()
            .active(None::<bool>)
            .private_key(None::<String>)
            .retired_until(Some(now() + RETIREMENT_SECONDS))
            .await?;
        if retired == 1 {
            generate().await?;
        }
        Ok(retired == 1)
    })
    .await?;
    if !rotated {
        return Ok(None);
    }
    status().await.map(Some)
}

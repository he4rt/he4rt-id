//! First-party products inside this application. They sign in through `/authorize` and keep their own sessions.
use accounts::User;
use authkestra_op::AuthorizationCode;
use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use laravel::db;
use laravel::model::create;
use sha2::{Digest, Sha256};

use crate::{ProductSession, digest, issuer, now, queries, random};

pub const SESSION_SECONDS: i64 = 2 * 60 * 60;

pub struct Product {
    pub id: &'static str,
    pub name: &'static str,
    pub origin: String,
    pub callback: String,
}

pub fn all() -> Vec<Product> {
    [("academy", "He4rt Academy"), ("conf", "He4rt Conf")]
        .into_iter()
        .map(|(id, name)| {
            let origin = format!("{}/{id}", issuer::origin());
            Product {
                id,
                name,
                callback: format!("{origin}/callback"),
                origin,
            }
        })
        .collect()
}

pub fn find(id: &str) -> Option<Product> {
    all().into_iter().find(|product| product.id == id)
}

/// What the ID proved to a product when its code was redeemed.
pub struct Proof {
    pub subject: String,
    pub nonce: String,
    pub auth_time: i64,
    product: &'static str,
    account: u64,
    identity_version: i64,
    device: String,
}

fn proves(code: &AuthorizationCode, product: &Product, verifier: &str) -> bool {
    let challenge = BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(verifier));
    code.client_id == product.id
        && code.redirect_uri == product.callback
        && code.code_challenge.as_deref() == Some(&challenge)
}

/// Redeem a code once. A code that belongs to another application is spent and refused.
pub async fn redeem(product: &Product, code: &str, verifier: &str) -> laravel::Result<Option<Proof>> {
    let redeemed = db::transaction(async |_| issuer::redeem(code).await).await?;
    let Some((code, grant, identity_version, Some(device))) = redeemed else {
        return Ok(None);
    };
    if !proves(&code, product, verifier) {
        return Ok(None);
    }
    let auth_time = code
        .identity
        .attributes
        .get(authkestra_engine::auth::state::IDENTITY_ATTR_AUTH_TIME)
        .and_then(|time| time.parse().ok());
    let (Some(auth_time), Some(nonce)) = (auth_time, code.nonce) else {
        return Ok(None);
    };
    Ok(Some(Proof {
        subject: code.identity.external_id,
        nonce,
        auth_time,
        product: product.id,
        account: grant.account,
        identity_version,
        device,
    }))
}

/// Open a product session and end the one this browser had. Returns the key for the product's cookie.
pub async fn open_session(proof: &Proof, previous: Option<&str>) -> laravel::Result<String> {
    let key = random();
    db::transaction(async |_| {
        if let Some(previous) = previous {
            close_session(previous).await?;
        }
        ProductSession::query()
            .filter(ProductSession::expires.le(now()))
            .delete()
            .await?;
        create!(ProductSession {
            hash: digest(&key),
            product: proof.product,
            account: proof.account,
            identity_version: proof.identity_version,
            device: &proof.device,
            expires: now() + SESSION_SECONDS
        })
        .await?;
        Ok(())
    })
    .await?;
    Ok(key)
}

/// The subject signed in to a product. Suspension, global logout and a removed device end the session at once.
pub async fn session(product: &Product, key: &str) -> laravel::Result<Option<String>> {
    let Some(session) = ProductSession::query()
        .filter(ProductSession::hash.eq(digest(key)) & ProductSession::product.eq(product.id))
        .filter(ProductSession::expires.gt(now()))
        .first()
        .await?
    else {
        return Ok(None);
    };
    let current = User::query()
        .filter(User::id.eq(session.account) & User::suspended_at.is_null())
        .filter(User::identity_version.eq(session.identity_version))
        .exists()
        .await?;
    if !current || !issuer::device_active(session.account, Some(&session.device)).await? {
        close_session(key).await?;
        return Ok(None);
    }
    queries::subject(session.account).await
}

pub async fn close_session(key: &str) -> laravel::Result<()> {
    ProductSession::query()
        .filter(ProductSession::hash.eq(digest(key)))
        .delete()
        .await?;
    Ok(())
}

/// Carry this browser's still-valid product session across the ID session rotation.
pub(crate) async fn keep_session(product: &Product, key: &str, user: &User, device: &str) -> laravel::Result<()> {
    let Some(mut session) = ProductSession::query()
        .filter(ProductSession::hash.eq(digest(key)) & ProductSession::product.eq(product.id))
        .filter(ProductSession::account.eq(user.id) & ProductSession::identity_version.eq(user.identity_version))
        .filter(ProductSession::expires.gt(now()))
        .lock_for_update()
        .first()
        .await?
    else {
        return Ok(());
    };
    if issuer::device_active(user.id, Some(&session.device)).await? {
        laravel::model::update!(session {
            identity_version: user.identity_version + 1,
            device: device.to_owned()
        })
        .await?;
    }
    Ok(())
}

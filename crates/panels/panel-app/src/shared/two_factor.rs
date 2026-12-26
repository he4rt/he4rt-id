use accounts::identity::{PASSWORD, PROOF, VERSION};
pub use accounts::identity::{enabled as identity_mode, password_only as local_password_only};
use accounts::{User, flags, identity, passkeys, recovery_codes, second_factor};
use laravel::config::{Section, session::Driver};
use laravel::cookie::{Cookie, SameSite};
use laravel::http::{Next, middleware};
use laravel::inertia;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::features::account::two_factor;

const COOKIE: &str = "trusted_browser";
pub const PENDING: &str = "two_factor.pending_totp";

#[derive(Clone, Section)]
struct TwoFactor {
    #[env("TWO_FACTOR_REMEMBER_DAYS", default = 30)]
    remember_days: u32,
}

#[derive(Deserialize, Serialize)]
struct Trust {
    user_id: u64,
    binding: [u8; 32],
    issued: i64,
    expires: i64,
}

pub async fn totp_enabled() -> laravel::Result<bool> {
    Ok(identity_mode() || laravel::feature::active(flags::two_factor).await?)
}

pub fn remember_days() -> u32 {
    laravel::config().section::<TwoFactor>().remember_days.clamp(1, 400)
}

pub fn server_session() -> bool {
    laravel::config().session.driver != Driver::Cookie
}

pub fn now() -> i64 {
    laravel::now().timestamp().as_second()
}

fn recent(user: &User, session: &Session, key: &str) -> bool {
    session
        .get::<(u64, i64)>(key)
        .is_some_and(|(id, time)| id == user.id && (0..600).contains(&(now() - time)))
}

pub fn recent_password(user: &User, session: &Session) -> bool {
    recent(user, session, PASSWORD)
}

pub fn recent_proof(user: &User, session: &Session) -> bool {
    recent(user, session, PROOF)
}

pub async fn can_enroll(user: &User, session: &Session) -> laravel::Result<bool> {
    // Remembering a browser never authorizes a new credential.
    Ok(recent_proof(user, session)
        || (recent_password(user, session)
            && !passkeys::enrolled(user.id).await?
            && (!totp_enabled().await? || !second_factor::totp_enrolled(user.id).await?)))
}

async fn binding(user: &User) -> laravel::Result<Option<[u8; 32]>> {
    let key = passkeys::credential_id(user.id).await?;
    let totp = second_factor::totp_id(user.id).await?;
    if key.is_none() && totp.is_none() {
        return Ok(None);
    }
    let material = format!("{}:{}:{key:?}:{totp:?}", user.id, user.password.as_str());
    Ok(Some(Sha256::digest(material).into()))
}

pub async fn after_password(user: &User, session: &Session, cookie: Option<String>) -> laravel::Result<bool> {
    session.forget(flags::VERIFIED_USER);
    session.forget(PROOF);
    session.forget(PENDING);
    session.forget("passkey_challenge");
    session.put(PASSWORD, (user.id, now()));
    if identity_mode() {
        session.put(VERSION, user.identity_version);
        return Ok(true);
    }
    if !flags::verification_required(user.id, None).await? {
        return Ok(false);
    }
    if let Some(trust) = cookie.and_then(|value| serde_json::from_str::<Trust>(&value).ok())
        && trust.user_id == user.id
        && (trust.issued..trust.expires).contains(&now())
        && now() - trust.issued < i64::from(remember_days()) * 86400
        && binding(user).await?.as_ref() == Some(&trust.binding)
    {
        session.put(flags::VERIFIED_USER, user.id);
        return Ok(false);
    }
    Ok(true)
}

/// Finish a verification. The first factor of an ID account also brings its recovery codes, shown only here.
pub async fn complete(user: &User, session: &Session, remember: bool, enrolled: bool) -> laravel::Result<Response> {
    let recovery_codes = if enrolled && identity_mode() && recovery_codes::remaining(user.id).await? == 0 {
        Some(recovery_codes::issue(user.id).await?)
    } else {
        None
    };
    session.regenerate()?;
    session.forget(PENDING);
    session.forget("passkey_challenge");
    session.put(flags::VERIFIED_USER, user.id);
    session.put(PROOF, (user.id, now()));
    inertia::clear_history()?;
    let mut response = Json(serde_json::json!({ "redirect": "/app", "recoveryCodes": recovery_codes }))
        .with_header("cache-control", "no-store");
    if remember
        && !identity_mode()
        && let Some(binding) = binding(user).await?
    {
        let days = i64::from(remember_days());
        let issued = now();
        let trust = Trust {
            user_id: user.id,
            binding,
            issued,
            expires: issued + days * 86400,
        };
        let cookie = Cookie::new(COOKIE, serde_json::to_string(&trust)?)
            .path("/")
            .http_only(true)
            .same_site(SameSite::Strict)
            .max_age(days.days());
        response = response.with_cookie(cookie);
    }
    Ok(response)
}

pub async fn login(user: &User, session: &Session, request: &Request) -> laravel::Result<bool> {
    after_password(user, session, request.cookie(COOKIE)).await
}

#[middleware]
pub async fn require_verification(
    Authenticated(user): Authenticated<User>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    let pending = if identity_mode() {
        !identity::verified(&user, &session)
    } else {
        flags::verification_required(user.id, session.get(flags::VERIFIED_USER)).await?
    };
    if pending {
        return Ok(redirect!(two_factor::show).into_response());
    }
    Ok(next.run(request).await)
}

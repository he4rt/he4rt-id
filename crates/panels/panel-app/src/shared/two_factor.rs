use accounts::{User, flags, passkeys, second_factor};
use laravel::config::{Section, app::Environment, session::Driver};
use laravel::cookie::{Cookie, SameSite};
use laravel::http::{Next, middleware};
use laravel::inertia;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::features::account::two_factor;

const COOKIE: &str = "trusted_browser";
const PASSWORD: &str = "two_factor.password";
const PROOF: &str = "two_factor.proof";
pub const PENDING: &str = "two_factor.pending_totp";

#[derive(Clone, Section)]
struct TwoFactor {
    #[env("HE4RT_ID", default = false)]
    he4rt_id: bool,
    #[env("HE4RT_ID_LOCAL_PASSWORD_ONLY", default = false)]
    local_password_only: bool,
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

pub fn identity_mode() -> bool {
    laravel::config().section::<TwoFactor>().he4rt_id
}

pub fn local_password_only() -> bool {
    let config = laravel::config();
    let settings = config.section::<TwoFactor>();
    settings.he4rt_id
        && settings.local_password_only
        && matches!(config.app.env, Environment::Local | Environment::Testing)
}

pub fn identity_auth_time(user: &User, session: &Session) -> Option<i64> {
    if local_password_only() {
        let (id, time) = session.get::<(u64, i64)>(PASSWORD)?;
        return (id == user.id && time <= now()).then_some(time);
    }
    proof_time(user, session)
}

fn proof_time(user: &User, session: &Session) -> Option<i64> {
    if session.get::<u64>(flags::VERIFIED_USER) != Some(user.id) {
        return None;
    }
    let (id, time) = session.get::<(u64, i64)>(PROOF)?;
    (id == user.id && time <= now()).then_some(time)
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

pub async fn can_enroll(user: &User, session: &Session) -> laravel::Result<bool> {
    // Remembering a browser never authorizes a new credential.
    Ok(recent(user, session, PROOF)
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

pub async fn complete(user: &User, session: &Session, remember: bool) -> laravel::Result<Response> {
    session.regenerate()?;
    session.forget(PENDING);
    session.forget("passkey_challenge");
    session.put(flags::VERIFIED_USER, user.id);
    session.put(PROOF, (user.id, now()));
    inertia::clear_history()?;
    let mut response = Json(serde_json::json!({"redirect": "/app"})).with_header("cache-control", "no-store");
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
        proof_time(&user, &session).is_none()
    } else {
        flags::verification_required(user.id, session.get(flags::VERIFIED_USER)).await?
    };
    if pending {
        return Ok(redirect!(two_factor::show).into_response());
    }
    Ok(next.run(request).await)
}

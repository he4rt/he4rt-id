use laravel::config::{Section, app::Environment};
use laravel::session::Session;

use crate::{User, flags};

#[derive(Clone, Section)]
struct Identity {
    #[env("HE4RT_ID", default = false)]
    enabled: bool,
    #[env("HE4RT_ID_LOCAL_PASSWORD_ONLY", default = false)]
    password_only: bool,
}

pub const ACCOUNT_READ: &str = "account:read";
pub const VERSION: &str = "identity.version";
pub const PASSWORD: &str = "two_factor.password";
pub const PROOF: &str = "two_factor.proof";

pub fn enabled() -> bool {
    laravel::config().section::<Identity>().enabled
}

pub fn password_only() -> bool {
    let config = laravel::config();
    let settings = config.section::<Identity>();
    settings.enabled && settings.password_only && matches!(config.app.env, Environment::Local | Environment::Testing)
}

pub fn current(user: &User, session: &Session) -> bool {
    user.suspended_at.is_none() && session.get::<i64>(VERSION) == Some(user.identity_version)
}

pub fn auth_time(user: &User, session: &Session) -> Option<i64> {
    if !current(user, session) {
        return None;
    }
    let key = if password_only() {
        PASSWORD
    } else if session.get::<u64>(flags::VERIFIED_USER) == Some(user.id) {
        PROOF
    } else {
        return None;
    };
    let (id, time) = session.get::<(u64, i64)>(key)?;
    (id == user.id && time <= laravel::now().timestamp().as_second()).then_some(time)
}

pub fn verified(user: &User, session: &Session) -> bool {
    enabled() && auth_time(user, session).is_some()
}

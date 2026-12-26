use accounts::{User, passkeys};
use laravel::cache;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::shared::two_factor::{can_enroll, server_session};

const PENDING: &str = "passkey_challenge";
const INVALID: &str = "Não foi possível confirmar a chave de acesso. Tente novamente.";
const REAUTHENTICATE: &str = "Confirme sua identidade antes de cadastrar uma chave de acesso.";

#[derive(Deserialize, Serialize, PartialEq)]
enum Purpose {
    Login,
    Registration,
    Verification,
}

#[derive(Deserialize, Serialize)]
struct Pending {
    user_id: u64,
    purpose: Purpose,
    state: passkeys::State,
    nonce: String,
}

pub async fn login_options(email: String, session: &Session) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    session.forget(PENDING);
    let Some(user) = User::query().filter(User::email.eq(&email)).first().await? else {
        invalid!(email => INVALID);
    };
    if !passkeys::enrolled(user.id).await? {
        invalid!(email => INVALID);
    }
    let challenge = passkeys::start(&user).await?;
    if challenge.registration {
        invalid!(email => INVALID);
    }
    issue(session, user.id, Purpose::Login, challenge).await
}

pub async fn options(user: &User, session: &Session) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    session.forget(PENDING);
    let challenge = passkeys::start(user).await?;
    let purpose = if challenge.registration {
        if !can_enroll(user, session).await? {
            invalid!(credential => REAUTHENTICATE);
        }
        Purpose::Registration
    } else {
        Purpose::Verification
    };
    issue(session, user.id, purpose, challenge).await
}

async fn issue(
    session: &Session,
    user_id: u64,
    purpose: Purpose,
    challenge: passkeys::Challenge,
) -> laravel::Result<Response> {
    let mode = if challenge.registration {
        "register"
    } else {
        "authenticate"
    };
    let nonce = format!("passkey:{}", laravel::str::random(40));
    cache::store("database")?.put(&nonce, true, 5.minutes()).await?;
    session.put(
        PENDING,
        Pending {
            user_id,
            purpose,
            state: challenge.state,
            nonce,
        },
    );

    Ok(Json(json!({ "mode": mode, "publicKey": challenge.options })).with_header("cache-control", "no-store"))
}

async fn consume(session: &Session) -> laravel::Result<Pending> {
    laravel::abort_unless(server_session(), 503)?;
    let Some(pending) = session.pull::<Pending>(PENDING) else {
        invalid!(credential => INVALID);
    };
    // Concurrent requests can read the same session. Only one can delete the unexpired nonce.
    if !cache::store("database")?.forget(&pending.nonce).await? {
        invalid!(credential => INVALID);
    }
    Ok(pending)
}

pub async fn authenticate(session: &Session, credential: Value) -> laravel::Result<User> {
    let pending = consume(session).await?;
    if pending.purpose != Purpose::Login {
        invalid!(credential => INVALID);
    }
    let Some(user) = User::find(pending.user_id).await? else {
        invalid!(credential => INVALID);
    };
    if !passkeys::finish(&user, pending.state, credential).await? {
        invalid!(credential => INVALID);
    }
    Ok(user)
}

/// Returns whether the ceremony enrolled a new key.
pub async fn verify(user: &User, session: &Session, credential: Value) -> laravel::Result<bool> {
    let pending = consume(session).await?;
    if pending.user_id != user.id || pending.purpose == Purpose::Login {
        invalid!(credential => INVALID);
    }
    let registration = pending.purpose == Purpose::Registration;
    if registration && !can_enroll(user, session).await? {
        invalid!(credential => REAUTHENTICATE);
    }
    if !passkeys::finish(user, pending.state, credential).await? {
        invalid!(credential => INVALID);
    }
    Ok(registration)
}

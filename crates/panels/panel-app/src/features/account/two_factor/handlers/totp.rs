use accounts::{User, second_factor};
use laravel::crypt;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use super::super::requests::{CreateTotpChallenge, VerifyCode};
use crate::shared::two_factor::{PENDING, can_enroll, complete, now, server_session};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(_): Valid<CreateTotpChallenge>,
) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    if second_factor::totp_enrolled(user.id).await? || !can_enroll(&user, &session).await? {
        invalid!(code => "Confirme sua identidade antes de configurar um autenticador.");
    }
    let (secret, uri) = second_factor::setup(&user)?;
    session.put(PENDING, (user.id, now() + 300, crypt::encrypt_string(&secret)?));
    Ok(Json(json!({ "secret": secret, "uri": uri })).with_header("cache-control", "no-store"))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<VerifyCode>,
) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    let secret = if second_factor::totp_enrolled(user.id).await? {
        None
    } else {
        let Some((id, expires, encrypted)) = session.get::<(u64, i64, String)>(PENDING) else {
            invalid!(code => "Inicie a configuração do autenticador.");
        };
        if id != user.id || expires <= now() || !can_enroll(&user, &session).await? {
            invalid!(code => "A configuração expirou. Comece novamente.");
        }
        Some(crypt::decrypt_string(&encrypted)?)
    };
    if !second_factor::verify(user.id, secret.as_deref(), &input.code).await? {
        invalid!(code => "Código inválido ou já utilizado. Use o próximo código do aplicativo.");
    }
    complete(&user, &session, input.remember, secret.is_some()).await
}

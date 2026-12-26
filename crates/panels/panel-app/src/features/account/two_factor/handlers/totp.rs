use accounts::{User, identity, second_factor};
use laravel::auth::TwoFactor;
use laravel::hash::Password;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use super::super::requests::{CreateTotpChallenge, VerifyCode};
use crate::shared::two_factor::{PENDING, can_enroll, complete, now, server_session};

fn pending(session: &Session, user: &User) -> bool {
    session
        .get::<(u64, i64)>(PENDING)
        .is_some_and(|(id, expires)| id == user.id && expires > now())
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    two_factor: TwoFactor<User>,
    Valid(_): Valid<CreateTotpChallenge>,
) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    if second_factor::totp_enrolled(user.id).await? || !can_enroll(&user, &session).await? {
        invalid!(code => "Confirme sua identidade antes de configurar um autenticador.");
    }
    if !pending(&session, &user) {
        // Cancel any expired setup before Laravel reuses the session's pending key.
        two_factor.disable().await?;
        session.put(PENDING, (user.id, now() + 300));
    }
    two_factor.enable().await?;
    let setup = two_factor.pending()?.or_abort(409)?;
    Ok(Json(json!({ "secret": setup.secret(), "uri": setup.otpauth_url() })).with_header("cache-control", "no-store"))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    session: Session,
    two_factor: TwoFactor<User>,
    Valid(input): Valid<VerifyCode>,
) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    let enrolled = second_factor::totp_enrolled(user.id).await?;
    if !enrolled && (!pending(&session, &user) || !can_enroll(&user, &session).await?) {
        invalid!(code => "A configuração expirou. Comece novamente.");
    }
    if user.two_factor.is_some() {
        two_factor.verify(&user, &Password::from(input.code)).await?;
    } else if !enrolled && identity::enabled() {
        two_factor.confirm(&Password::from(input.code)).await?;
    } else {
        // Existing keys and the starter's optional authenticator keep their original storage.
        let setup = if enrolled {
            None
        } else {
            Some(two_factor.pending()?.or_abort(409)?)
        };
        if !second_factor::verify(user.id, setup.as_ref().map(|s| s.secret()), &input.code).await? {
            invalid!(code => "Código inválido ou já utilizado. Use o próximo código do aplicativo.");
        }
        if setup.is_some() {
            two_factor.disable().await?;
        }
    }
    complete(&user, &session, input.remember, !enrolled).await
}

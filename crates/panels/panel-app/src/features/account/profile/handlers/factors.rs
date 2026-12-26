use accounts::{Factor, User, actions, flags};
use laravel::auth::TwoFactor;
use laravel::db;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::DeleteFactor;
use super::passwords::edit;
use crate::features::account::two_factor;
use crate::shared::two_factor::recent_proof;

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params(factor): Params<String>,
    session: Session,
    two_factor: TwoFactor<User>,
    Valid(_): Valid<DeleteFactor>,
) -> laravel::Result<Redirect> {
    let (factor, notice) = match factor.as_str() {
        "authenticator" => (Factor::Authenticator, "Aplicativo autenticador removido."),
        "passkey" => (Factor::Passkey, "Chave de acesso removida."),
        _ => laravel::abort!(404),
    };
    if !recent_proof(&user, &session) {
        invalid!(confirmed => "Sua confirmação expirou. Confirme sua identidade e tente novamente.");
    }
    let protected = db::transaction(async |_| {
        if factor == Factor::Authenticator && user.two_factor.is_some() {
            two_factor.disable().await?;
        }
        actions::remove_factor(&user, factor).await
    })
    .await?;
    if protected {
        return Ok(redirect!(edit).with("status", notice));
    }
    // Without a factor the session is no longer verified, and the recent proof only allows a new enrollment.
    session.forget(flags::VERIFIED_USER);
    Ok(redirect!(two_factor::show).with_query([("setup", "1")]))
}

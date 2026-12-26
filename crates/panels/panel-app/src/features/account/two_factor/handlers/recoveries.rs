use accounts::{User, recovery_codes};
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::RedeemCode;
use crate::shared::two_factor::{complete, server_session};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<RedeemCode>,
) -> laravel::Result<Response> {
    laravel::abort_unless(server_session(), 503)?;
    if !recovery_codes::redeem(user.id, &input.code).await? {
        invalid!(code => "Código inválido ou já utilizado. Confira os caracteres ou use outro código.");
    }
    let response = complete(&user, &session, false, false).await?;
    let remaining = recovery_codes::remaining(user.id).await?;
    session.flash(
        "status",
        format!("Código de recuperação usado. Restam {remaining}. Se perdeu o aparelho, abra Segurança, remova o método antigo e cadastre outro."),
    );
    Ok(response)
}

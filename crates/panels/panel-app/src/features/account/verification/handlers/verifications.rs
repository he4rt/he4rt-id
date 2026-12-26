use accounts::User;
use laravel::auth::{EmailVerification, MustVerifyEmail};
use laravel::prelude::*;

use super::super::requests::SendVerificationLink;
use crate::features::account::consent::{self, handlers::addresses};
use crate::features::account::profile::handlers::profiles;
use crate::features::home;

const PENDING_SIGN_IN: &str = "verification.pending_sign_in";

/// Where the link in the e-mail ends: the sign-in that asked for the address, or the profile.
pub async fn show(session: Session, request: Request) -> laravel::Result<Redirect> {
    session.reflash();
    if let Some(tx) = session.get::<String>(PENDING_SIGN_IN)
        && consent::is_pending(&request, &tx).await?
    {
        return Ok(redirect!(home::show).with_query([("tx", tx)]));
    }
    Ok(redirect!(profiles::edit))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    verification: EmailVerification<User>,
    Valid(input): Valid<SendVerificationLink>,
) -> laravel::Result<Redirect> {
    verification.send_link(&user).await?;
    let status = if user.has_verified_email() {
        "Seu e-mail já está confirmado.".to_owned()
    } else if laravel::config().mail.default == "log" {
        "Pedido recebido. Neste ambiente de teste, a confirmação não envia e-mails reais.".to_owned()
    } else {
        format!("Enviamos um link para {}. Ele vale por 60 minutos.", user.email)
    };
    let destination = if let Some(tx) = input.tx {
        session.put(PENDING_SIGN_IN, &tx);
        redirect!(addresses::show).with_query([("tx", tx)])
    } else {
        session.forget(PENDING_SIGN_IN);
        redirect!(profiles::edit)
    };
    Ok(destination.with("status", status))
}

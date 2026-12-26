use accounts::User;
use laravel::auth::{EmailVerification, MustVerifyEmail};
use laravel::prelude::*;

use super::super::requests::SendVerificationLink;

pub async fn store(
    Authenticated(user): Authenticated<User>,
    verification: EmailVerification<User>,
    Valid(_): Valid<SendVerificationLink>,
) -> laravel::Result<Redirect> {
    verification.send_link(&user).await?;
    let status = if user.has_verified_email() {
        "Seu e-mail já está confirmado.".to_owned()
    } else if laravel::config().mail.default == "log" {
        "Pedido recebido. Neste ambiente de teste, a confirmação não envia e-mails reais.".to_owned()
    } else {
        format!("Enviamos um link para {}. Ele vale por 60 minutos.", user.email)
    };
    Ok(Redirect::back().with("status", status))
}

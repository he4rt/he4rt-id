use accounts::{User, identity};
use laravel::auth::Passwords;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::requests::CreatePasswordResetLink;

pub async fn create() -> Page {
    head::merge(Head::new().title("Recuperar acesso"));
    inertia::render("auth/forgot-password", props! {})
}

pub async fn store(
    passwords: Passwords<User>,
    Valid(form): Valid<CreatePasswordResetLink>,
) -> laravel::Result<Redirect> {
    passwords.send_reset_link(&form.email).await?;

    let status = match laravel::config().mail.default.as_str() {
        "he4rt-local" => "Se houver uma conta com esse e-mail, o link estará na caixa de teste privada desta máquina.",
        "log" if identity::enabled() => {
            "Solicitação recebida. Neste ambiente de teste, a recuperação não envia e-mails reais."
        }
        _ => "Se houver uma conta com esse e-mail, você receberá um link para criar uma nova senha.",
    };
    Ok(redirect!(create).with("status", status))
}

use accounts::User;
use laravel::hash::Password;
use laravel::prelude::*;

use crate::features::developers::applications;
use crate::shared::INTENDED;

#[laravel::query]
pub struct SignInAttempt {
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub tx: Option<String>,
    pub start: Option<String>,
}

impl SignInAttempt {
    /// A guest who came from the landing page to build an app continues in Developers.
    pub fn remember_start(&self, session: &Session) -> laravel::Result<()> {
        if crate::shared::two_factor::identity_mode() && self.start.as_deref() == Some("app") {
            session.put(INTENDED, route!(applications::index)?);
        }
        Ok(())
    }

    pub fn continue_login(self) -> Redirect {
        let redirect = if crate::shared::two_factor::local_password_only() {
            redirect!(crate::features::home::show)
        } else {
            redirect!(crate::features::account::two_factor::show)
        };
        if crate::shared::two_factor::identity_mode()
            && let Some(tx) = self.tx
        {
            return redirect.with_query([("tx", tx)]);
        }
        redirect
    }
}

#[laravel::input]
#[validate(anyone)]
pub struct CreateSession {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
    #[validate(required.message("Informe sua senha."))]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteSession {}

#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct CreateRegistration {
    #[validate(bail, required.message("Informe seu nome."), max_length(255).message("Use até 255 caracteres."))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(
        bail,
        required.message("Informe seu e-mail."),
        email.message("Informe um e-mail válido."),
        max_length(255).message("Use até 255 caracteres."),
        unique(User::email).message("Este e-mail já tem uma conta.")
    )]
    pub email: String,
    #[validate(
        bail,
        required.message("Informe uma senha."),
        password.message("Use pelo menos 8 caracteres."),
        confirmed.message("As senhas precisam ser iguais.")
    )]
    pub password: Password,
}

#[laravel::input]
#[validate(anyone)]
pub struct CreatePasswordResetLink {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
}

#[laravel::query]
pub struct EditPassword {
    #[default]
    pub email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdatePassword {
    #[validate(required)]
    pub token: String,
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
    #[validate(
        bail,
        required.message("Informe uma nova senha."),
        password.message("Use pelo menos 8 caracteres."),
        confirmed.message("As senhas precisam ser iguais.")
    )]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ConfirmPassword {
    #[validate(required.message("Informe sua senha atual."))]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CancelConfirmation {
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub intention: Option<String>,
}

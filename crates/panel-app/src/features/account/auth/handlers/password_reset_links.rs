use app::domains::accounts::User;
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

    Ok(redirect!(create).with(
        "status",
        "Se houver uma conta com esse e-mail, você receberá um link para criar uma nova senha.",
    ))
}

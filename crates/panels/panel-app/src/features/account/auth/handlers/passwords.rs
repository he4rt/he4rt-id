use accounts::{User, actions, identity};
use laravel::auth::Passwords;
use laravel::db;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::data::ResetLink;
use super::super::requests::{EditPassword, UpdatePassword};
use super::sessions;

#[laravel::auth::page(reset_password)]
pub async fn edit(
    passwords: Passwords<User>,
    Params(token): Params<String>,
    Query(EditPassword { email }): Query<EditPassword>,
) -> laravel::Result<Page> {
    head::merge(Head::new().title("Redefinir senha"));

    let link = passwords
        .validate(&email, &token)
        .await?
        .map(|_| ResetLink { email, token });
    Ok(inertia::render("auth/reset-password", props! { link }))
}

pub async fn update(passwords: Passwords<User>, Valid(form): Valid<UpdatePassword>) -> laravel::Result<Redirect> {
    if identity::enabled() {
        db::transaction(async |_| {
            let user = passwords.reset(&form.email, &form.token, &form.password).await?;
            laravel::auth::PersonalAccessToken::revoke_all(&user).await?;
            actions::revoke_sessions(&user).await
        })
        .await?;
    } else {
        passwords.reset(&form.email, &form.token, &form.password).await?;
    }
    inertia::clear_history()?;

    Ok(redirect!(sessions::create).with("status", "Senha atualizada. Entre com a nova senha."))
}

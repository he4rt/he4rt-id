use app::domains::accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::requests::UpdatePassword;
use crate::shared::data::Account;

pub async fn edit(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    head::merge(Head::new().title("Segurança"));
    let account = Account::from_user(user).await?;
    Ok(inertia::render("profile/security", props! { account }))
}

pub async fn update(auth: Auth<User>, Valid(input): Valid<UpdatePassword>) -> laravel::Result<Redirect> {
    auth.update_password(&input.password).await?;
    inertia::clear_history()?;
    Ok(redirect!(edit).with("status", "Senha alterada. Suas outras sessões foram encerradas."))
}

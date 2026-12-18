use accounts::{User, actions};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::requests::UpdateProfile;
use crate::shared::data::Account;

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    session: laravel::session::Session,
) -> laravel::Result<Page> {
    head::merge(Head::new().title("Meu perfil"));
    let account = Account::from_user(user, &session).await?;
    Ok(inertia::render("profile/edit", props! { account }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    actions::update_profile(user, input.name, input.email).await?;
    inertia::clear_history()?;
    Ok(redirect!(edit).with("status", "Perfil atualizado."))
}

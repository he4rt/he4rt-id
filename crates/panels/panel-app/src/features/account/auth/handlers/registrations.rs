use accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use super::super::requests::CreateRegistration;
use crate::features::account::teams;

pub async fn create() -> Page {
    head::merge(Head::new().title("Criar conta"));
    inertia::render("auth/register", props! {})
}

pub async fn store(
    auth: Auth<User>,
    session: Session,
    Valid(form): Valid<CreateRegistration>,
) -> laravel::Result<Redirect> {
    let user = create!(User { ..form }).await?;
    auth.login(&user).await?;
    inertia::clear_history()?;

    if crate::shared::two_factor::after_password(&user, &session, None).await? {
        return Ok(redirect!(crate::features::account::two_factor::show));
    }
    Ok(redirect!(teams::create))
}

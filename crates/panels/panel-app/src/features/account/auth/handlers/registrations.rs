use accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use super::super::requests::CreateRegistration;
use super::super::requests::SignInAttempt;
use crate::features::account::teams;

pub async fn create() -> Page {
    head::merge(Head::new().title("Criar conta"));
    inertia::render("auth/register", props! {})
}

pub async fn store(
    auth: Auth<User>,
    session: Session,
    Query(attempt): Query<SignInAttempt>,
    Valid(form): Valid<CreateRegistration>,
) -> laravel::Result<Redirect> {
    let user = create!(User { ..form }).await?;
    auth.login(&user).await?;
    inertia::clear_history()?;
    attempt.remember_start(&session)?;

    if crate::shared::two_factor::after_password(&user, &session, None).await? {
        return Ok(attempt.continue_login());
    }
    Ok(redirect!(teams::create))
}

use accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::rate_limit::Limit;

use super::super::requests::{CreateSession, DeleteSession};
use crate::features::home;
use crate::shared::data::RegistrationFlags;

#[laravel::auth::page(login)]
pub async fn create() -> laravel::Result<Page> {
    head::merge(Head::new().title("Entrar"));
    let flags = RegistrationFlags::resolve().await?;
    Ok(inertia::render("auth/login", props! { flags }))
}

pub async fn store(auth: Auth<User>, Valid(form): Valid<CreateSession>) -> laravel::Result<Redirect> {
    auth.attempt(&form.email, &form.password)
        .throttle(Limit::per_minute(5))
        .await?;
    inertia::clear_history()?;

    Ok(Redirect::intended(home::show, ()))
}

pub async fn destroy(auth: Auth<User>, Valid(_): Valid<DeleteSession>) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia::clear_history()?;

    Ok(redirect!(create))
}

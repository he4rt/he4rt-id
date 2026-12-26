use accounts::{User, identity};
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use super::super::requests::SignInAttempt;
use super::super::requests::{CreateSession, DeleteSession};
use crate::features::home;
use crate::shared::data::RegistrationFlags;

#[laravel::auth::page(login)]
pub async fn create() -> laravel::Result<Page> {
    head::merge(Head::new().title("Entrar"));
    let flags = RegistrationFlags::resolve().await?;
    Ok(inertia::render("auth/login", props! { flags }))
}

pub async fn store(
    auth: Auth<User>,
    session: Session,
    Query(attempt): Query<SignInAttempt>,
    form: ValidRequest<CreateSession>,
) -> laravel::Result<Redirect> {
    let user = if identity::enabled() {
        login_identity(&auth, &form).await?
    } else {
        auth.attempt(&form.email, &form.password).await?
    };
    inertia::clear_history()?;
    attempt.remember_start(&session)?;

    if crate::shared::two_factor::login(&user, &session, form.request()).await? {
        return Ok(attempt.continue_login());
    }
    Ok(Redirect::intended(home::show, ()))
}

pub async fn destroy(auth: Auth<User>, Valid(_): Valid<DeleteSession>) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia::clear_history()?;

    Ok(redirect!(create))
}

async fn login_identity(auth: &Auth<User>, form: &ValidRequest<CreateSession>) -> laravel::Result<User> {
    let Some(user) = auth.validate(&form.email, &form.password).await? else {
        invalid!(email => laravel::lang::get!("These credentials do not match our records."));
    };
    if user.suspended_at.is_some() {
        // Laravel clears the login limit as soon as the password matches.
        let key = format!("suspended:{}|{}", user.id, form.request().ip_network());
        if rate_limit::attempt(&key, Limit::per_minute(5)).await?.is_err() {
            invalid!(email => "Muitas tentativas. Aguarde um minuto.");
        }
        invalid!(email => "Sua conta foi suspensa. Entre em contato com a administração da He4rt.");
    }
    auth.login(&user).await?;
    Ok(user)
}

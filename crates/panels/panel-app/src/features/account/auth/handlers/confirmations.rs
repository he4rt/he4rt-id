use accounts::User;
use base64::{Engine, prelude::BASE64_URL_SAFE_NO_PAD};
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use sha2::{Digest, Sha256};

use super::super::requests::{CancelConfirmation, ConfirmPassword};
use crate::features::account::profile::handlers::passwords;
use crate::features::developers::applications;

#[laravel::auth::page(confirm_password)]
pub async fn create(session: Session) -> Page {
    head::merge(Head::new().title("Confirmar senha"));
    inertia::render("auth/confirm-password", props! { intention => intention(&session) })
}

pub async fn store(auth: Auth<User>, Valid(form): Valid<ConfirmPassword>) -> laravel::Result<Redirect> {
    auth.confirm_password(&form.password).await?;
    Ok(Redirect::intended(applications::index, ()))
}

pub async fn destroy(session: Session, Valid(input): Valid<CancelConfirmation>) -> Redirect {
    if input.intention.is_some() && input.intention == intention(&session) {
        session.forget("url.intended");
    }
    redirect!(passwords::edit)
}

// An older tab must never cancel another redirect, especially a pending OAuth sign-in.
fn intention(session: &Session) -> Option<String> {
    let destination = session.get::<String>("url.intended")?;
    let url = url::Url::parse(&destination).ok()?;
    (url.path() == "/app/account/tokens" || url.path().starts_with("/app/developers/"))
        .then(|| BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(destination)))
}

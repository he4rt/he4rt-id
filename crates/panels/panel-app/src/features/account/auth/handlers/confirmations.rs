use accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::requests::ConfirmPassword;
use crate::features::developers::applications;

#[laravel::auth::page(confirm_password)]
pub async fn create() -> Page {
    head::merge(Head::new().title("Confirmar senha"));
    inertia::render("auth/confirm-password", props! {})
}

pub async fn store(auth: Auth<User>, Valid(form): Valid<ConfirmPassword>) -> laravel::Result<Redirect> {
    auth.confirm_password(&form.password).await?;
    Ok(Redirect::intended(applications::index, ()))
}

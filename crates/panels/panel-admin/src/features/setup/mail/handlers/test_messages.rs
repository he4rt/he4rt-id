use accounts::{User, UserPolicy};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use notifications::mail::actions;

use super::super::{data::TestPage, requests::CreateTestMessage};
use super::messages;

pub async fn create(Authenticated(actor): Authenticated<User>) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    head::merge(Head::new().title("Enviar e-mail de teste"));
    Ok(inertia::render(
        "mail/test",
        TestPage {
            recipient: actor.email,
            mailer: laravel::config().mail.default.clone(),
        },
    )
    .without_ssr())
}

pub async fn store(Valid(input): Valid<CreateTestMessage>) -> laravel::Result<Redirect> {
    actions::send_test_message(input.into_message().await?).await?;
    Ok(redirect!(messages::index).with("status", "E-mail de teste enviado à fila."))
}

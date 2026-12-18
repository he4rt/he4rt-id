use accounts::User;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;

use super::super::{ceremony, data::ChallengePage, requests::CreateChallenge};

pub async fn show(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Page> {
    head::merge(Head::new().title("Verificação em duas etapas"));
    let page = ChallengePage::resolve(&user, &session).await?;
    Ok(inertia::render("two-factor/challenge", page))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(_): Valid<CreateChallenge>,
) -> laravel::Result<Response> {
    ceremony::options(&user, &session).await
}

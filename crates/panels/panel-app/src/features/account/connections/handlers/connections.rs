use super::super::{queries, requests::RevokeAccess};
use accounts::User;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;

pub async fn index(user: User, session: Session) -> laravel::Result<Page> {
    let page = queries::directory(user, &session).await?;
    head::merge(Head::new().title("Minha conta"));
    Ok(inertia::render("connections/index", page).without_ssr())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params(client_id): Params<String>,
    Valid(form): Valid<RevokeAccess>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(
        identity::actions::revoke_access(&user, &client_id, &form.generation).await?,
        404,
    )?;
    Ok(redirect!(crate::features::home::show).with(
        "status",
        "Acesso retirado. O produto gerencia as sessões que já estavam abertas.",
    ))
}

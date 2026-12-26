use super::super::{
    queries,
    requests::{CreateApplication, DisableApplication, Registration},
};
use accounts::User;
use identity::{Client, ClientPolicy, actions};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::validation::invalid;

pub async fn index(Authenticated(actor): Authenticated<User>, session: Session) -> laravel::Result<Page> {
    actor.authorize(ClientPolicy::publish, ()).await?;
    let page = queries::directory(actor, &session).await?;
    head::merge(Head::new().title("He4rt Developers"));
    Ok(inertia::render("applications/index", page).without_ssr())
}

pub async fn create(
    Authenticated(actor): Authenticated<User>,
    session: Session,
    Query(input): Query<Registration>,
) -> laravel::Result<Page> {
    actor.authorize(ClientPolicy::publish, ()).await?;
    let page = queries::registration(actor, &session, input.draft).await?;
    head::merge(Head::new().title("Nova aplicação"));
    Ok(inertia::render("applications/create", page).without_ssr())
}

pub async fn show(
    Authenticated(actor): Authenticated<User>,
    client: Client,
    session: Session,
) -> laravel::Result<Page> {
    actor.authorize(ClientPolicy::manage, &client).await?;
    head::merge(Head::new().title(client.name.clone()));
    let page = queries::details(actor, client, &session).await?;
    let response = inertia::render("applications/show", page).without_ssr();
    Ok(match session.pull::<identity::Credentials>("issued_client") {
        Some(credentials) => response.flash("credentials", credentials),
        None => response,
    })
}

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    Valid(input): Valid<CreateApplication>,
) -> laravel::Result<Redirect> {
    let (client, credentials) = actions::register_client(&actor, input.into()).await?;
    Ok(redirect!(show, &client).with("issued_client", credentials))
}

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    client: Client,
    Valid(_): Valid<DisableApplication>,
) -> laravel::Result<Redirect> {
    if !actions::disable_client(&actor, &client).await? {
        invalid!(confirmed => "Aplicação indisponível. Atualize a página.");
    }
    Ok(redirect!(index).with("status", "Aplicação desativada."))
}

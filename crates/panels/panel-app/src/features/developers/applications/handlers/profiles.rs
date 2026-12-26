use super::super::{data::PublicApplication, requests::UpdateProfile};
use super::applications;
use crate::shared::{data::ProjectInfo, head::public};
use accounts::User;
use identity::{Client, actions};
use laravel::head;
use laravel::inertia::{self, Page};
use laravel::prelude::*;

pub async fn show(Params(client_id): Params<String>) -> laravel::Result<Page> {
    let client = Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq("active") & Client::published.eq(true))
        .first()
        .await?
        .or_abort(404)?;
    let profile = ProjectInfo::from(&client);
    head::merge(
        public(
            profile
                .description
                .as_deref()
                .unwrap_or("Aplicação da comunidade He4rt."),
        )
        .title(client.name.clone()),
    );
    Ok(inertia::render(
        "applications/public",
        PublicApplication {
            sandbox: client.is_sandbox(),
            app_name: client.name,
            profile,
        },
    ))
}

pub async fn update(
    Authenticated(actor): Authenticated<User>,
    client: Client,
    Valid(input): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(
        actions::update_client_profile(&actor, &client, input.into()).await?,
        404,
    )?;
    Ok(redirect!(applications::show, &client))
}

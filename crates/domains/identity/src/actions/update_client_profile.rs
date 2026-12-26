use crate::{Client, ClientPolicy, ClientProfile};
use accounts::User;
use laravel::auth::Authorizable;
use laravel::model::update;

pub async fn update_client_profile(actor: &User, client: &Client, profile: ClientProfile) -> laravel::Result<bool> {
    actor.authorize(ClientPolicy::manage, client).await?;
    profile.validate()?;
    let editable = Client::query().filter(
        Client::id.eq(client.id) & Client::owner.eq(&client.owner) & Client::status.is_in(["pending", "active"]),
    );
    Ok(update!(editable {
        description: profile.description,
        repository_url: profile.repository_url,
        landing_url: profile.landing_url,
        published: profile.published
    })
    .await?
        == 1)
}

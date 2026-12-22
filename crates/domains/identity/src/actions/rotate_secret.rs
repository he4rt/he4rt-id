use crate::{Client, ClientPolicy, Credentials};
use accounts::User;
use laravel::auth::Authorizable;
use laravel::validation::invalid;

pub async fn rotate_secret(actor: &User, client: &Client) -> laravel::Result<Credentials> {
    actor.authorize(ClientPolicy::manage, client).await?;
    if !matches!(client.status.as_str(), "active" | "pending")
        || Client::query()
            .filter(Client::id.eq(client.id) & Client::status.eq(&client.status))
            .update()
            .status("rotating")
            .await?
            != 1
    {
        invalid!(name => "A aplicação mudou. Atualize a página e tente novamente.");
    }
    super::provision::provision(client, "rotating", &client.status).await
}

use crate::{Client, ClientPolicy};
use accounts::User;
use laravel::auth::Authorizable;

pub async fn disable_client(actor: &User, client: &Client) -> laravel::Result<bool> {
    actor.authorize(ClientPolicy::manage, client).await?;
    let changed = Client::query()
        .filter(Client::id.eq(client.id) & Client::status.is_in(["active", "pending"]))
        .update()
        .status("disabled")
        .cleanup(true)
        .await?;
    if changed == 1 {
        super::flush_revocations().await?;
    }
    Ok(changed == 1)
}

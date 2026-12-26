use crate::{Client, ClientPolicy};
use accounts::User;
use laravel::{auth::Authorizable, db};

pub async fn disable_client(actor: &User, client: &Client) -> laravel::Result<bool> {
    actor.authorize(ClientPolicy::manage, client).await?;
    db::transaction(async |_| {
        let changed = Client::query()
            .filter(Client::id.eq(client.id) & Client::status.is_in(["active", "pending"]))
            .update()
            .status("disabled")
            .await?;
        if changed == 1 {
            super::withdraw_all(&client.client_id).await?;
        }
        Ok(changed == 1)
    })
    .await
}

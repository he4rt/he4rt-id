use crate::{Client, Decision};
use accounts::{User, UserPolicy};
use laravel::{auth::Authorizable, db};

pub async fn review_client(actor: &User, client: &Client, decision: Decision) -> laravel::Result<bool> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let (before, after) = match decision {
        Decision::Approve => ("pending", "active"),
        Decision::Reject => ("pending", "rejected"),
        Decision::Disable => ("active", "disabled"),
    };
    db::transaction(async |_| {
        let changed = Client::query()
            .filter(Client::id.eq(client.id) & Client::status.eq(before))
            .update()
            .status(after)
            .await?;
        if changed == 1 && decision != Decision::Approve {
            super::withdraw_all(&client.client_id).await?;
        }
        Ok(changed == 1)
    })
    .await
}

use accounts::User;
use identity::{Client, Decision};
use laravel::db;

use super::record;

pub async fn review_application(actor: &User, client: &Client, decision: Decision) -> laravel::Result<bool> {
    db::transaction(async |_| {
        if !identity::actions::review_client(actor, client, decision).await? {
            return Ok(false);
        }
        let operation = match decision {
            Decision::Approve => "client.approved",
            Decision::Reject => "client.rejected",
            Decision::Disable => "client.disabled",
        };
        record(Some(actor), operation, &client.client_id).await?;
        Ok(true)
    })
    .await
}

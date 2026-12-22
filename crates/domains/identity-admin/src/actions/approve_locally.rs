use laravel::db;

use super::record;

pub async fn approve_locally(client_id: &str) -> laravel::Result<bool> {
    db::transaction(async |_| {
        if !identity::actions::approve_locally(client_id).await? {
            return Ok(false);
        }
        record(None, "client.approved", client_id).await?;
        Ok(true)
    })
    .await
}

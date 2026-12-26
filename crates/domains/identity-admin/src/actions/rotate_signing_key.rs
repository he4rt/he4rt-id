use accounts::User;
use laravel::db;

use super::record;

pub async fn rotate_signing_key(actor: &User, expected_kid: &str) -> laravel::Result<bool> {
    db::transaction(async |_| {
        let Some(next) = identity::actions::rotate_key(actor, expected_kid).await? else {
            return Ok(false);
        };
        record(Some(actor), "key.rotated", &next.kid).await?;
        Ok(true)
    })
    .await
}

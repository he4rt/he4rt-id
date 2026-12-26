use laravel::db;

use super::record;

/// Grant or remove administrator access from the server's console. The audit has no actor.
pub async fn set_privileges(email: &str, admin: bool) -> laravel::Result<bool> {
    db::transaction(async |_| {
        let Some(user_id) = accounts::actions::set_admin(email, admin).await? else {
            return Ok(false);
        };
        let operation = if admin { "admin.granted" } else { "admin.revoked" };
        record(None, operation, &user_id.to_string()).await?;
        Ok(true)
    })
    .await
}

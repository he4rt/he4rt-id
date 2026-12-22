use laravel::db;

use super::record;

pub async fn set_local_privileges(email: &str, admin: bool) -> laravel::Result<bool> {
    db::transaction(async |_| {
        let (changed, operation) = if admin {
            (accounts::actions::promote_local_admin(email).await?, "admin.granted")
        } else {
            (accounts::actions::demote_local_admin(email).await?, "admin.revoked")
        };
        let Some(user_id) = changed else {
            return Ok(false);
        };
        record(None, operation, &user_id.to_string()).await?;
        Ok(true)
    })
    .await
}

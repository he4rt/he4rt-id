use laravel::db::{self, col};
use laravel::model::update;

use crate::User;

pub async fn revoke_sessions(user: &User) -> laravel::Result<()> {
    db::transaction(async |_| {
        update!(User::query().filter(User::id.eq(user.id)) { identity_version += 1 }).await?;
        clear_sessions(user.id).await
    })
    .await
}

pub(super) async fn clear_sessions(user_id: u64) -> laravel::Result<()> {
    db::table(laravel::config().session.table.as_str())
        .filter(col("user_id").eq(user_id))
        .delete()
        .await?;
    Ok(())
}

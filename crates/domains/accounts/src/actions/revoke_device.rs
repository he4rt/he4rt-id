use laravel::db::col;

use crate::{User, queries};

pub async fn revoke_device(user: &User, current: &str, handle: &str) -> laravel::Result<bool> {
    let ids: Vec<String> = queries::sessions(user)
        .filter(col("id").ne(current))
        .pluck("id")
        .await?;
    let Some(id) = ids.into_iter().find(|id| queries::device_handle(id) == handle) else {
        return Ok(false);
    };
    Ok(queries::sessions(user).filter(col("id").eq(id)).delete().await? == 1)
}

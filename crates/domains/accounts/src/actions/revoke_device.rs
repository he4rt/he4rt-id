use laravel::db::{self, col};

use crate::{User, queries};

// A code can be exchanged just before revocation for a two-hour product session.
const REVOCATION_SECONDS: i64 = 3 * 60 * 60;

pub async fn revoke_device(user: &User, current: &str, handle: &str) -> laravel::Result<bool> {
    let ids: Vec<String> = queries::sessions(user)
        .filter(col("id").ne(current))
        .pluck("id")
        .await?;
    let Some(id) = ids.into_iter().find(|id| queries::device_handle(id) == handle) else {
        return Ok(false);
    };
    db::transaction(async |_| {
        if queries::sessions(user).filter(col("id").eq(id)).delete().await? != 1 {
            return Ok(false);
        }
        let now = laravel::now().timestamp().as_second();
        db::table("identity_device_revocations")
            .filter(col("expires_at").le(now))
            .delete()
            .await?;
        db::table("identity_device_revocations")
            .insert(db::values! {
                account_id: user.id,
                device: handle,
                expires_at: now + REVOCATION_SECONDS,
            })
            .await?;
        Ok(true)
    })
    .await
}

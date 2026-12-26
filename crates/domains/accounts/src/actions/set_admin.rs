use laravel::db;
use laravel::model::update;

use super::revoke_sessions::clear_sessions;
use crate::{User, identity};

/// For an operator with shell access to the server. No request handler may call it.
pub async fn set_admin(email: &str, is_admin: bool) -> laravel::Result<Option<u64>> {
    if !identity::enabled() {
        return Ok(None);
    }

    db::transaction(async |_| {
        let Some(user) = User::query().filter(User::email.eq(email)).first().await? else {
            return Ok(None);
        };
        let eligible = User::query()
            .filter(User::id.eq(user.id) & User::email.eq(email))
            .filter(User::is_admin.eq(!is_admin) & User::suspended_at.is_null());
        if update!(eligible { is_admin, identity_version += 1 }).await? == 0 {
            return Ok(None);
        }
        clear_sessions(user.id).await?;
        Ok(Some(user.id))
    })
    .await
}

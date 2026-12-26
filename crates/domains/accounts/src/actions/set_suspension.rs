use laravel::auth::Authorizable;
use laravel::db;
use laravel::model::update;

use super::revoke_sessions::clear_sessions;
use crate::{User, UserPolicy};

pub async fn set_suspension(actor: &User, target: &User, suspended: bool) -> laravel::Result<bool> {
    db::transaction(async |_| {
        let actor = User::find_or_fail(actor.id).await?;
        if !actor.can(UserPolicy::manage_suspension, target).await? {
            return Ok(false);
        }

        let filter = User::id.eq(target.id) & User::is_admin.eq(false);
        let query = User::query().filter(filter).filter(if suspended {
            User::suspended_at.is_null()
        } else {
            User::suspended_at.is_not_null()
        });
        let suspended_at = suspended.then(|| laravel::now().timestamp().as_second());
        if update!(query { suspended_at, identity_version += 1 }).await? == 0 {
            return Ok(false);
        }
        if suspended {
            laravel::auth::PersonalAccessToken::revoke_all(target).await?;
        }
        clear_sessions(target.id).await?;
        Ok(true)
    })
    .await
}

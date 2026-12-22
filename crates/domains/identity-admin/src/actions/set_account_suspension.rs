use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
use laravel::db;

use super::record;

pub async fn set_account_suspension(actor: &User, user: &User, suspended: bool) -> laravel::Result<bool> {
    actor.authorize(UserPolicy::manage_suspension, user).await?;
    db::transaction(async |_| {
        if !accounts::actions::set_suspension(actor, user, suspended).await? {
            return Ok(false);
        }
        let action = if suspended {
            "account.suspended"
        } else {
            "account.reactivated"
        };
        record(Some(actor), action, &user.id.to_string()).await?;
        Ok(true)
    })
    .await
}

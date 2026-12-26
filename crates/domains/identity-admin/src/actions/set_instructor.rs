use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
use laravel::db;

use super::record;

pub async fn set_instructor(actor: &User, user: &User, instructor: bool) -> laravel::Result<bool> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    db::transaction(async |_| {
        let subject = identity::issuer::ensure_subject(user.id).await?;
        if !products::actions::set_instructor(&subject, instructor).await? {
            return Ok(false);
        }
        let operation = if instructor {
            "instructor.granted"
        } else {
            "instructor.revoked"
        };
        record(Some(actor), operation, &user.id.to_string()).await?;
        Ok(true)
    })
    .await
}

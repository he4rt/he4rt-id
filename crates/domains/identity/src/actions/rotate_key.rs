use crate::KeyStatus;
use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;

pub async fn rotate_key(actor: &User, expected_kid: &str) -> laravel::Result<Option<KeyStatus>> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    Ok(integration_he4rt::rotate(expected_kid).await.map(KeyStatus::from))
}

use accounts::{User, UserPolicy};
use identity::KeyStatus;
use laravel::auth::Authorizable;

use super::record;

pub async fn rotate_signing_key(actor: &User, expected_kid: &str) -> laravel::Result<bool> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let Some(current) = identity::queries::key_status().await? else {
        return Ok(false);
    };
    if current.kid != expected_kid {
        return Ok(false);
    }
    Ok(rotate(Some(actor), expected_kid).await?.is_some())
}

pub(super) async fn rotate(actor: Option<&User>, expected_kid: &str) -> laravel::Result<Option<KeyStatus>> {
    // The signer is external. Preserve the request even if the reply is lost.
    record(actor, "key.requested", expected_kid).await?;
    let result = match actor {
        Some(user) => identity::actions::rotate_key(user, expected_kid).await,
        None => Ok(integration_he4rt::rotate(expected_kid).await.map(KeyStatus::from)),
    };
    match &result {
        Ok(Some(next)) => record(actor, "key.rotated", &next.kid).await?,
        _ => record(actor, "key.unconfirmed", expected_kid).await?,
    }
    result
}

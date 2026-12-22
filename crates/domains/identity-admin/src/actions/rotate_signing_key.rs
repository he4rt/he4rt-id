use accounts::{User, UserPolicy};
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

    // The signer is external. Preserve the request even if the reply is lost.
    record(actor, "key.requested", &current.kid).await?;
    let result = identity::actions::rotate_key(actor, expected_kid).await;
    match result {
        Ok(Some(next)) => {
            record(actor, "key.rotated", &next.kid).await?;
            Ok(true)
        }
        outcome => {
            record(actor, "key.unconfirmed", &current.kid).await?;
            outcome.map(|_| false)
        }
    }
}

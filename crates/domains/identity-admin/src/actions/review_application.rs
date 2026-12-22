use accounts::{User, UserPolicy};
use identity::{Client, Decision};
use laravel::auth::Authorizable;
use laravel::db;

use super::record;

pub enum ReviewOutcome {
    Unchanged,
    Applied,
    CleanupPending,
}

pub async fn review_application(actor: &User, client: &Client, decision: Decision) -> laravel::Result<ReviewOutcome> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let changed = db::transaction(async |_| {
        if !identity::actions::review_client(actor, client, decision).await? {
            return Ok(false);
        }
        let operation = match decision {
            Decision::Approve => "client.approved",
            Decision::Reject => "client.rejected",
            Decision::Disable => "client.disabled",
        };
        record(Some(actor), operation, &client.client_id).await?;
        Ok(true)
    })
    .await?;

    // The issuer must only purge grants after the registry and audit have committed.
    if !changed {
        return Ok(ReviewOutcome::Unchanged);
    }
    if !matches!(decision, Decision::Approve)
        && identity::actions::flush_revocations().await.is_err()
        && Client::find_or_fail(client.id).await?.cleanup
    {
        return Ok(ReviewOutcome::CleanupPending);
    }
    Ok(ReviewOutcome::Applied)
}

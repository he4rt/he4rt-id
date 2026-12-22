mod review_application;
mod rotate_signing_key;
mod set_account_suspension;

use accounts::User;
use laravel::model::create;

use crate::IdentityAudit;

pub use review_application::{ReviewOutcome, review_application};
pub use rotate_signing_key::rotate_signing_key;
pub use set_account_suspension::set_account_suspension;

async fn record(actor: &User, operation: &'static str, target: &str) -> laravel::Result<()> {
    create!(IdentityAudit {
        actor_id: actor.id,
        operation,
        target,
    })
    .await?;
    Ok(())
}

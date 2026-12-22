mod approve_locally;
mod review_application;
mod rotate_locally;
mod rotate_signing_key;
mod set_account_suspension;
mod set_local_privileges;

use accounts::User;
use laravel::model::create;

use crate::IdentityAudit;

pub use approve_locally::approve_locally;
pub use review_application::{ReviewOutcome, review_application};
pub use rotate_locally::rotate_locally;
pub use rotate_signing_key::rotate_signing_key;
pub use set_account_suspension::set_account_suspension;
pub use set_local_privileges::set_local_privileges;

async fn record(actor: Option<&User>, operation: &'static str, target: &str) -> laravel::Result<()> {
    create!(IdentityAudit {
        actor_id: actor.map(|user| user.id),
        operation,
        target,
    })
    .await?;
    Ok(())
}

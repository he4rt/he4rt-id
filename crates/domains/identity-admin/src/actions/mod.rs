mod review_application;
mod rotate_signing_key;
mod set_account_suspension;
mod set_instructor;
mod set_privileges;

use accounts::User;
use laravel::model::create;

use crate::IdentityAudit;

pub use review_application::review_application;
pub use rotate_signing_key::rotate_signing_key;
pub use set_account_suspension::set_account_suspension;
pub use set_instructor::set_instructor;
pub use set_privileges::set_privileges;

async fn record(actor: Option<&User>, operation: &'static str, target: &str) -> laravel::Result<()> {
    create!(IdentityAudit {
        actor_id: actor.map(|user| user.id),
        operation,
        target,
    })
    .await?;
    Ok(())
}

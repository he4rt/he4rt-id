mod disable_client;
mod logout_other_devices;
mod record_activity;
mod register_client;
mod review_client;
mod revoke_access;
mod rotate_key;
mod rotate_secret;
mod update_client_profile;

use argon2::{Argon2, PasswordHasher};

pub use disable_client::disable_client;
pub use logout_other_devices::logout_other_devices;
pub use record_activity::record_activity;
pub use register_client::{register_client, validate_registration};
pub use review_client::review_client;
pub use revoke_access::revoke_access;
pub use rotate_key::rotate_key;
pub use rotate_secret::rotate_secret;
pub use update_client_profile::update_client_profile;

use crate::{Attempt, Grant};

/// A new client secret and the only form of it that is stored.
fn new_secret() -> laravel::Result<(String, String)> {
    let secret = hex::encode(rand::random::<[u8; 32]>());
    let hash = Argon2::default()
        .hash_password(secret.as_bytes())
        .map_err(|_| laravel::Error::msg("Falha ao proteger o segredo"))?
        .to_string();
    Ok((secret, hash))
}

/// End everything the client received. Codes and tokens go with their grants.
async fn withdraw_all(client_id: &str) -> laravel::Result<()> {
    Attempt::query()
        .filter(Attempt::client_id.eq(client_id))
        .delete()
        .await?;
    Grant::query().filter(Grant::client_id.eq(client_id)).delete().await?;
    Ok(())
}

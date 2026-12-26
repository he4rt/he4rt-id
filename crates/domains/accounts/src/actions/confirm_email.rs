use laravel::auth::{EmailVerification, InvalidVerificationLink};
use laravel::db;

use crate::User;

/// Record that the signed-in user opened the link sent to their address.
pub async fn confirm_email(user: &User, verification: &EmailVerification<User>) -> laravel::Result<()> {
    db::transaction(async |_| {
        // Without the lock, an address changed at the same time would be confirmed by the old address's link.
        let current = User::query().lock_for_update().find_or_fail(user.id).await?;
        if current.email != user.email {
            return Err(laravel::Error::new(403, InvalidVerificationLink));
        }
        verification.verify().await?;
        Ok(())
    })
    .await
}

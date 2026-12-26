use laravel::db::{self, col};

use crate::{Factor, User, passkeys, recovery_codes, second_factor};

/// Remove a factor so another can be enrolled in its place. Returns whether the account still has one.
pub async fn remove_factor(user: &User, factor: Factor) -> laravel::Result<bool> {
    let table = match factor {
        Factor::Authenticator => "authenticators",
        Factor::Passkey => "passkeys",
    };
    db::transaction(async |_| {
        // Removing both at once must not leave recovery codes behind.
        db::table("users").lock_for_update().find::<User>(user.id).await?;
        db::table(table).filter(col("user_id").eq(user.id)).delete().await?;
        let protected = passkeys::enrolled(user.id).await? || second_factor::totp_enrolled(user.id).await?;
        if !protected {
            recovery_codes::clear(user.id).await?;
        }
        Ok(protected)
    })
    .await
}

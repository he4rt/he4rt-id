use accounts::{User, actions, identity, queries};
use laravel::{auth::Auth, db, hash::Password, session::Session};

use crate::products::{self, Product};

pub async fn logout_other_devices(
    user: &User,
    auth: &Auth<User>,
    session: &Session,
    password: &Password,
    products: Vec<(Product, String)>,
) -> laravel::Result<bool> {
    let renewed = db::transaction(async |_| {
        let current = User::query().lock_for_update().find_or_fail(user.id).await?;
        if !identity::current(&current, session) {
            return Ok(false);
        }
        auth.logout_other_devices(password).await?;
        actions::revoke_sessions(&current).await?;
        let device = queries::device_handle(&session.id());
        for (product, key) in products {
            products::keep_session(&product, &key, &current, &device).await?;
        }
        Ok(true)
    })
    .await?;
    if renewed {
        session.put(identity::VERSION, user.identity_version + 1);
    }
    Ok(renewed)
}

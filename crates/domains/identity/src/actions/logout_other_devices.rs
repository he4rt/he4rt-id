use accounts::{User, actions, identity};
use laravel::{auth::Auth, db, hash::Password, session::Session};

pub async fn logout_other_devices(
    user: &User,
    auth: &Auth<User>,
    session: &Session,
    password: &Password,
) -> laravel::Result<bool> {
    let renewed = db::transaction(async |_| {
        let current = User::query().lock_for_update().find_or_fail(user.id).await?;
        if !identity::current(&current, session) {
            return Ok(false);
        }
        auth.logout_other_devices(password).await?;
        actions::revoke_sessions(&current).await?;
        Ok(true)
    })
    .await?;
    if renewed {
        session.put(identity::VERSION, user.identity_version + 1);
    }
    Ok(renewed)
}

use accounts::User;
use identity::actions;
use laravel::{auth::Auth, inertia, prelude::*};

use super::super::requests::DeleteOtherSessions;
use super::passwords;

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(form): Valid<DeleteOtherSessions>,
) -> laravel::Result<Redirect> {
    let renewed = actions::logout_other_devices(&user, &auth, &session, &form.password).await?;
    laravel::abort_unless(renewed, 403)?;
    inertia::clear_history()?;
    Ok(redirect!(passwords::edit).with("status", "Você saiu dos outros dispositivos."))
}

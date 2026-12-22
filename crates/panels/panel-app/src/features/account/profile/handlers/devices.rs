use accounts::{User, actions};
use laravel::prelude::*;

use super::super::requests::DeleteDevice;
use super::passwords;

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Params(handle): Params<String>,
    Valid(_): Valid<DeleteDevice>,
) -> laravel::Result<Redirect> {
    let removed = actions::revoke_device(&user, &session.id(), &handle).await?;
    laravel::abort_unless(removed, 404)?;
    Ok(redirect!(passwords::edit).with("status", "Sessão encerrada."))
}

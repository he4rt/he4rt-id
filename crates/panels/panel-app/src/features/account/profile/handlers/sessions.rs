use accounts::{User, actions};
use laravel::auth::Auth;
use laravel::inertia;
use laravel::prelude::*;

use super::super::requests::DeleteSessions;
use crate::features::account::auth;

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    Valid(_): Valid<DeleteSessions>,
) -> laravel::Result<Redirect> {
    actions::revoke_sessions(&user).await?;
    auth.logout().await?;
    inertia::clear_history()?;
    Ok(redirect!(auth::login).with("status", "Todas as sessões do He4rt ID foram encerradas."))
}

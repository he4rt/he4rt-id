use accounts::User;
use laravel::inertia;
use laravel::prelude::*;
use teams::{Team, actions};

use super::super::requests::DeleteMembership;
use crate::features::home;
use crate::shared::middleware::CURRENT_TEAM;

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    session: Session,
    Valid(_): Valid<DeleteMembership>,
) -> laravel::Result<Redirect> {
    actions::leave_team(&actor, &team).await?;
    session.forget(CURRENT_TEAM);
    inertia::clear_history()?;
    Ok(redirect!(home::show).with("status", "Você saiu da equipe."))
}

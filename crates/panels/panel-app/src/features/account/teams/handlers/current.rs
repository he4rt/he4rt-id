use laravel::inertia;
use laravel::prelude::*;
use teams::Team;

use super::super::requests::UpdateCurrentTeam;
use crate::features::home;
use crate::shared::middleware::CURRENT_TEAM;

pub async fn update(team: Team, session: Session, Valid(_): Valid<UpdateCurrentTeam>) -> laravel::Result<Redirect> {
    session.put(CURRENT_TEAM, team.id);
    inertia::clear_history()?;
    Ok(redirect!(home::show))
}

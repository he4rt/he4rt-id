use accounts::User;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::features::account::teams as onboarding;

pub const CURRENT_TEAM: &str = "current_team_id";

#[middleware]
pub async fn require_team(
    Authenticated(user): Authenticated<User>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    if accounts::identity::enabled() && request.path().trim_end_matches('/') == "/app" {
        return Ok(next.run(request).await);
    }
    let selected = session.get::<u64>(CURRENT_TEAM);
    let current = teams::queries::current(&user, selected).await?;
    if request.route("team").is_some() {
        let id: u64 = request.route_as("team")?;
        // A stale tab must never apply its form to a different active team.
        laravel::abort_unless(current.as_ref().is_some_and(|team| team.id == id), 404)?;
    }
    let Some(team) = current else {
        session.forget(CURRENT_TEAM);
        return Ok(redirect!(onboarding::create).into_response());
    };
    if selected != Some(team.id) {
        session.put(CURRENT_TEAM, team.id);
    }
    Ok(next.run(request).await)
}

use accounts::User;
use laravel::auth::Authorizable;
use laravel::db;

use crate::{Team, TeamPolicy};

pub async fn leave_team(user: &User, team: &Team) -> laravel::Result<()> {
    db::transaction(async |_| {
        let current = Team::query().lock_for_update().find_or_fail(team.id).await?;
        user.authorize(TeamPolicy::view, &current).await?;
        super::remove_member::detach(&current, user.id).await
    })
    .await
}

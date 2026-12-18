use laravel::db;
use laravel::model::update;

use crate::{Actor, Team, TeamDetails};

pub async fn update_team(actor: Actor<'_>, team: &Team, details: TeamDetails) -> laravel::Result<Team> {
    db::transaction(async |_| {
        let mut team = actor.lock(team).await?;
        let details = details.validate()?;
        super::unique_slug(
            update!(team {
                name: details.name,
                slug: details.slug,
                color: details.color,
            })
            .await,
        )?;
        Ok(team)
    })
    .await
}

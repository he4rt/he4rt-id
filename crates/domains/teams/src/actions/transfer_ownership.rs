use laravel::db;
use laravel::model::update;

use crate::{Actor, Team};

pub async fn transfer_ownership(actor: Actor<'_>, team: &Team, user_id: u64) -> laravel::Result<Team> {
    db::transaction(async |_| {
        let mut team = actor.lock(team).await?;
        super::remove_member::detach(&team, user_id).await?;
        team.collaborators().attach([team.owner_id]).await?;
        update!(team { owner_id: user_id }).await?;
        Ok(team)
    })
    .await
}

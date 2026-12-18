use laravel::db;
use laravel::feature::{self, HasFeatures};

use crate::{Actor, Team};

pub async fn delete_team(actor: Actor<'_>, team: &Team) -> laravel::Result<()> {
    db::transaction(async |_| {
        let team = actor.lock(team).await?;
        for flag in feature::defined().filter(|flag| flag.is_for::<Team>()) {
            team.features().forget(flag).await?;
        }
        team.delete().await?;
        Ok(())
    })
    .await
}

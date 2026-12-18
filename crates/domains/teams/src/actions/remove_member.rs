use laravel::db;
use laravel::validation::invalid;

use crate::{Actor, Team};

pub async fn remove_member(actor: Actor<'_>, team: &Team, user_id: u64) -> laravel::Result<()> {
    db::transaction(async |_| {
        let team = actor.lock(team).await?;
        detach(&team, user_id).await
    })
    .await
}

pub(super) async fn detach(team: &Team, user_id: u64) -> laravel::Result<()> {
    if user_id == team.owner_id {
        invalid!(user_id => "Transfira a propriedade da equipe antes de sair.");
    }
    if i64::try_from(user_id).is_err() || team.collaborators().detach([user_id]).await? == 0 {
        invalid!(user_id => "Esta pessoa não faz parte da equipe.");
    }
    Ok(())
}

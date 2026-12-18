use laravel::db;
use laravel::validation::invalid;

use crate::{Actor, Team};

pub async fn add_member(actor: Actor<'_>, team: &Team, email: &str) -> laravel::Result<()> {
    db::transaction(async |_| {
        let team = actor.lock(team).await?;
        let Some(user) = super::by_email(email).await? else {
            invalid!(email => "Nenhuma conta encontrada com este e-mail.");
        };
        if user.id == team.owner_id {
            invalid!(email => "Esta pessoa já faz parte da equipe.");
        }
        match team.collaborators().attach(&user).await {
            Err(error) if db::is_unique_violation(&error) => invalid!(email => "Esta pessoa já faz parte da equipe."),
            result => result,
        }
    })
    .await
}

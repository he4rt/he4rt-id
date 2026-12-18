use accounts::User;
use laravel::prelude::*;
use teams::{Actor, Team, actions};

use super::super::requests::{CreateMember, DeleteMember};
use super::teams::show;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(input): Valid<CreateMember>,
) -> laravel::Result<Redirect> {
    actions::add_member(Actor::Owner(&actor), &team, &input.email).await?;
    Ok(redirect!(show, &team).with("status", "Membro adicionado."))
}

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(input): Valid<DeleteMember>,
) -> laravel::Result<Redirect> {
    actions::remove_member(Actor::Owner(&actor), &team, input.user_id).await?;
    Ok(redirect!(show, &team).with("status", "Membro removido."))
}

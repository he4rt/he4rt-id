use accounts::User;
use laravel::prelude::*;
use teams::{Actor, Team, actions};

use super::super::requests::CreateOwnership;
use super::teams::show;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(input): Valid<CreateOwnership>,
) -> laravel::Result<Redirect> {
    let team = actions::transfer_ownership(Actor::Owner(&actor), &team, input.user_id).await?;
    Ok(redirect!(show, &team).with("status", "Propriedade transferida."))
}

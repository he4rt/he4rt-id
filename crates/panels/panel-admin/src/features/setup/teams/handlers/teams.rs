use accounts::{User, UserPolicy};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use teams::{Actor, Team, actions, queries};

use super::super::data::{TeamDirectory, TeamPage};
use super::super::requests::{CreateTeam, DeleteTeam, ListTeams, UpdateTeam};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(filters): Query<ListTeams>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let teams = queries::directory(&actor, &filters.search, filters.page).await?;
    head::merge(Head::new().title("Equipes"));
    Ok(inertia::render("teams/index", TeamDirectory::new(teams, filters.search)).without_ssr())
}

pub async fn create(Authenticated(actor): Authenticated<User>) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    head::merge(Head::new().title("Criar equipe"));
    Ok(inertia::render("teams/create", inertia::props! {}).without_ssr())
}

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    Valid(input): Valid<CreateTeam>,
) -> laravel::Result<Redirect> {
    let owner = input.owner_email.clone();
    let team = actions::create_team_for(&actor, &owner, input.into()).await?;
    Ok(redirect!(show, &team).with("status", "Equipe criada."))
}

pub async fn show(Authenticated(actor): Authenticated<User>, team: Team) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    head::merge(Head::new().title(team.name.clone()));
    let page = TeamPage {
        members: queries::members(&team).await?,
        owner_id: team.owner_id,
        team: team.into(),
    };
    Ok(inertia::render("teams/show", page).without_ssr())
}

pub async fn update(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(input): Valid<UpdateTeam>,
) -> laravel::Result<Redirect> {
    let team = actions::update_team(Actor::Admin(&actor), &team, input.into()).await?;
    Ok(redirect!(show, &team).with("status", "Alterações salvas."))
}

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(_): Valid<DeleteTeam>,
) -> laravel::Result<Redirect> {
    actions::delete_team(Actor::Admin(&actor), &team).await?;
    Ok(redirect!(index).with("status", "Equipe excluída."))
}

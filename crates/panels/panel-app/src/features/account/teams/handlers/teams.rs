use accounts::User;
use laravel::feature::HasFeatures;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use teams::{Actor, Team, TeamPolicy, actions, flags, queries};

use super::super::data::{Member, TeamFlags, TeamPage};
use super::super::requests::{CreateTeam, DeleteTeam, UpdateTeam};
use crate::features::home;
use crate::shared::data::Account;
use crate::shared::middleware::CURRENT_TEAM;

pub async fn create(Authenticated(actor): Authenticated<User>, session: Session) -> laravel::Result<Page> {
    head::merge(Head::new().title("Criar equipe"));
    let account = Account::from_user(actor, &session).await?;
    Ok(inertia::render("teams/create", props! { account }))
}

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    session: Session,
    Valid(input): Valid<CreateTeam>,
) -> laravel::Result<Redirect> {
    let team = actions::create_team(&actor, input.into()).await?;
    session.put(CURRENT_TEAM, team.id);
    inertia::clear_history()?;
    Ok(redirect!(home::show).with("status", "Equipe criada."))
}

pub async fn show(Authenticated(actor): Authenticated<User>, team: Team, session: Session) -> laravel::Result<Page> {
    actor.authorize(TeamPolicy::view, &team).await?;
    let can_manage = actor.can(TeamPolicy::manage, &team).await?;
    let member_directory = team.features().active(flags::member_directory).await?;
    let members = if can_manage || member_directory {
        queries::members(&team)
            .await?
            .into_iter()
            .map(|member| Member {
                owner: member.id == team.owner_id,
                member,
            })
            .collect()
    } else {
        Vec::new()
    };
    head::merge(Head::new().title(team.name.clone()));
    let page = TeamPage {
        account: Account::from_user(actor, &session).await?,
        team: team.into(),
        can_manage,
        members,
        flags: TeamFlags { member_directory },
    };
    Ok(inertia::render("teams/show", page))
}

pub async fn update(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    Valid(input): Valid<UpdateTeam>,
) -> laravel::Result<Redirect> {
    let team = actions::update_team(Actor::Owner(&actor), &team, input.into()).await?;
    Ok(redirect!(show, &team).with("status", "Alterações salvas."))
}

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    team: Team,
    session: Session,
    Valid(_): Valid<DeleteTeam>,
) -> laravel::Result<Redirect> {
    actions::delete_team(Actor::Owner(&actor), &team).await?;
    session.forget(CURRENT_TEAM);
    inertia::clear_history()?;
    Ok(redirect!(home::show).with("status", "Equipe excluída."))
}

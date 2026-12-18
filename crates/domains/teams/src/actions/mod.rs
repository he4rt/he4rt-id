mod add_member;
mod create_team;
mod create_team_for;
mod delete_team;
mod leave_team;
mod remove_member;
mod transfer_ownership;
mod update_team;

use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
use laravel::db;
use laravel::validation::invalid;

use crate::{Actor, Team, TeamPolicy};

pub use add_member::add_member;
pub use create_team::create_team;
pub use create_team_for::create_team_for;
pub use delete_team::delete_team;
pub use leave_team::leave_team;
pub use remove_member::remove_member;
pub use transfer_ownership::transfer_ownership;
pub use update_team::update_team;

impl Actor<'_> {
    // Serialize membership changes and recheck ownership after any concurrent transfer.
    async fn lock(&self, team: &Team) -> laravel::Result<Team> {
        let current = Team::query().lock_for_update().find_or_fail(team.id).await?;
        match self {
            Self::Owner(user) => user.authorize(TeamPolicy::manage, &current).await?,
            Self::Admin(user) => user.authorize(UserPolicy::access_admin, ()).await?,
        }
        Ok(current)
    }
}

async fn by_email(email: &str) -> laravel::Result<Option<User>> {
    User::query()
        .filter(User::email.eq(email.trim().to_lowercase()))
        .first()
        .await
}

fn unique_slug<T>(result: laravel::Result<T>) -> laravel::Result<T> {
    match result {
        Err(error) if db::is_unique_violation(&error) => invalid!(slug => "Este identificador já está em uso."),
        other => other,
    }
}

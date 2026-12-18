use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
use laravel::validation::invalid;

use crate::{Team, TeamDetails};

pub async fn create_team_for(admin: &User, owner_email: &str, details: TeamDetails) -> laravel::Result<Team> {
    admin.authorize(UserPolicy::access_admin, ()).await?;
    let Some(owner) = super::by_email(owner_email).await? else {
        invalid!(owner_email => "Nenhuma conta encontrada com este e-mail.");
    };
    super::create_team(&owner, details).await
}

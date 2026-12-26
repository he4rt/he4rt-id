use accounts::{User, UserPolicy, flags};
use laravel::auth::{Authorizable, MustVerifyEmail};
use laravel::feature;
use laravel::session::Session;
use laravel::time::Timestamp;
use serde::Serialize;
use teams::Team;

use super::middleware::CURRENT_TEAM;

#[derive(Clone, Serialize)]
pub struct TeamSummary {
    id: u64,
    name: String,
    slug: String,
    color: String,
}

impl From<Team> for TeamSummary {
    fn from(team: Team) -> Self {
        Self {
            id: team.id,
            name: team.name,
            slug: team.slug,
            color: team.color,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    name: String,
    email: String,
    email_verified: bool,
    avatar: Option<String>,
    created_at: Timestamp,
    can_admin: bool,
    teams: Vec<TeamSummary>,
    current_team: Option<TeamSummary>,
}

impl Account {
    pub async fn from_user(user: User, session: &Session) -> laravel::Result<Self> {
        let teams: Vec<TeamSummary> = if accounts::identity::enabled() {
            Vec::new()
        } else {
            teams::queries::for_user(&user)
                .await?
                .into_iter()
                .map(Into::into)
                .collect()
        };
        let selected = session.get::<u64>(CURRENT_TEAM);
        let current_team = teams
            .iter()
            .find(|team| Some(team.id) == selected)
            .or_else(|| teams.first())
            .cloned();
        Ok(Self {
            teams,
            current_team,
            can_admin: user.can(UserPolicy::access_admin, ()).await?,
            email_verified: user.has_verified_email(),
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            created_at: user.created_at,
        })
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegistrationFlags {
    registration_enabled: bool,
}

impl RegistrationFlags {
    pub async fn resolve() -> laravel::Result<Self> {
        Ok(Self {
            registration_enabled: feature::active(flags::registration).await?,
        })
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectInfo {
    pub description: Option<String>,
    pub repository_url: Option<String>,
    pub landing_url: Option<String>,
}

impl From<&identity::Client> for ProjectInfo {
    fn from(client: &identity::Client) -> Self {
        Self {
            description: client.description.clone(),
            repository_url: client.repository_url.clone(),
            landing_url: client.landing_url.clone(),
        }
    }
}

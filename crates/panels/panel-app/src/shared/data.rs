use accounts::{User, UserPolicy, flags};
use laravel::auth::Authorizable;
use laravel::feature;
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    name: String,
    email: String,
    created_at: Timestamp,
    can_admin: bool,
}

impl Account {
    pub async fn from_user(user: User) -> laravel::Result<Self> {
        Ok(Self {
            can_admin: user.can(UserPolicy::access_admin, ()).await?,
            name: user.name,
            email: user.email,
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

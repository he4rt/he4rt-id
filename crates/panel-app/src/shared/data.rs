use app::domains::accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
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

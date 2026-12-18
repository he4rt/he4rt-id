use accounts::User;
use feature_flags::FlagChange;
use laravel::time::Timestamp;
use serde::Serialize;
use serde_json::Value;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FlagsPage {
    pub flags: Vec<Flag>,
    pub target: String,
    pub selected_user: Option<SelectedUser>,
    pub changes: Vec<Change>,
}

#[derive(Serialize)]
pub struct Flag {
    pub name: String,
    pub scope: Scope,
    pub rich: bool,
    // A rich flag can store JSON null. Only an absent field means unassigned.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub value: Option<Value>,
}

#[derive(Serialize)]
#[serde(tag = "value", content = "label", rename_all = "lowercase")]
pub enum Scope {
    User(&'static str),
    Global(&'static str),
    Unsupported(&'static str),
}

#[derive(Serialize)]
pub struct SelectedUser {
    id: u64,
    name: String,
    email: String,
}

impl From<User> for SelectedUser {
    fn from(user: User) -> Self {
        Self {
            id: user.id,
            name: user.name,
            email: user.email,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Change {
    id: u64,
    name: String,
    actor_id: u64,
    user_id: Option<u64>,
    operation: String,
    created_at: Timestamp,
}

impl From<FlagChange> for Change {
    fn from(change: FlagChange) -> Self {
        Self {
            id: change.id,
            name: change.name,
            actor_id: change.actor_id,
            user_id: change.user_id,
            operation: change.operation,
            created_at: change.created_at,
        }
    }
}

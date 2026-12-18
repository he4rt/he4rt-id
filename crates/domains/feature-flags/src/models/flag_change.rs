use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct FlagChange {
    pub id: u64,
    pub actor_id: u64,
    pub user_id: Option<u64>,
    pub team_id: Option<u64>,
    pub name: String,
    pub operation: String,
    pub created_at: Timestamp,
}

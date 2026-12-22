use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct IdentityAudit {
    pub id: u64,
    pub actor_id: Option<u64>,
    pub operation: String,
    pub target: String,
    pub created_at: Timestamp,
}

use laravel::model::model;

#[model(table = "identity_activity")]
pub struct Activity {
    pub id: u64,
    pub account: u64,
    pub client_id: String,
    pub action: String,
    pub occurred_at: i64,
}

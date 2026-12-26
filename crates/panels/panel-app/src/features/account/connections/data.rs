use crate::shared::data::{Account, ProjectInfo};
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Directory {
    pub account: Account,
    pub password_only: bool,
    pub grants: Vec<Grant>,
    pub agents: Vec<identity_mcp::Connection>,
    pub activity: Vec<Entry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Grant {
    pub id: u64,
    pub sandbox: bool,
    pub generation: String,
    pub client_id: String,
    pub name: String,
    pub callback: String,
    pub profile: ProjectInfo,
    pub published: bool,
    pub shares_name: bool,
    pub shares_email: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: i64,
    pub client_id: String,
    pub name: String,
    pub action: String,
    pub occurred_at: Timestamp,
}

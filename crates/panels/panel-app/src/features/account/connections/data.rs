use crate::shared::data::Account;
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Directory {
    pub account: Account,
    pub password_only: bool,
    pub products: Vec<Product>,
    pub grants: Vec<Grant>,
    pub activity: Vec<Entry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Product {
    pub client_id: String,
    pub name: String,
    pub origin: String,
    pub description: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Grant {
    pub generation: String,
    pub client_id: String,
    pub name: String,
    pub callback: String,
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

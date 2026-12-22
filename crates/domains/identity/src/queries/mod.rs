use crate::{Activity, Client, KeyStatus};

pub async fn clients() -> laravel::Result<Vec<Client>> {
    Client::query().order_by(Client::id.desc()).limit(100).get().await
}
pub async fn activity() -> laravel::Result<Vec<Activity>> {
    Activity::query().order_by(Activity::id.desc()).limit(100).get().await
}
pub async fn key_status() -> laravel::Result<Option<KeyStatus>> {
    Ok(integration_he4rt::keys().await.map(KeyStatus::from))
}
pub async fn active(client_id: &str) -> laravel::Result<Option<Client>> {
    Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq("active"))
        .first()
        .await
}

use crate::{Client, KeyStatus};

pub async fn key_status() -> laravel::Result<Option<KeyStatus>> {
    Ok(integration_he4rt::keys().await.map(KeyStatus::from))
}
pub async fn active(client_id: &str) -> laravel::Result<Option<Client>> {
    Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq("active"))
        .first()
        .await
}

pub async fn published_by(user: &accounts::User) -> laravel::Result<Vec<Client>> {
    let Some(owner) = integration_he4rt::subject(user.id, false).await? else {
        return Ok(Vec::new());
    };
    Client::query()
        .filter(Client::owner.eq(owner))
        .order_by(Client::id.desc())
        .get()
        .await
}

pub async fn connections(user: &accounts::User) -> laravel::Result<integration_he4rt::Directory> {
    use laravel::auth::Authorizable;
    user.authorize(crate::ClientPolicy::connections, ()).await?;
    integration_he4rt::directory(user.id).await
}

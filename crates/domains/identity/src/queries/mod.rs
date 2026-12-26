use accounts::User;

use crate::{Activity, Client, Grant, KeyStatus, Subject};

pub async fn key_status() -> laravel::Result<KeyStatus> {
    crate::issuer::status().await
}

pub async fn active(client_id: &str) -> laravel::Result<Option<Client>> {
    Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq("active"))
        .first()
        .await
}

pub async fn subject(account: u64) -> laravel::Result<Option<String>> {
    Subject::query()
        .filter(Subject::account.eq(account))
        .value(Subject::subject)
        .await
}

pub async fn published_by(user: &User) -> laravel::Result<Vec<Client>> {
    let Some(owner) = subject(user.id).await? else {
        return Ok(Vec::new());
    };
    Client::query()
        .filter(Client::owner.eq(owner))
        .order_by(Client::id.desc())
        .get()
        .await
}

pub async fn recent_activity(client: &Client) -> laravel::Result<Vec<Activity>> {
    Activity::query()
        .filter(Activity::client_id.eq(&client.client_id))
        .order_by(Activity::id.desc())
        .limit(30)
        .get()
        .await
}

pub async fn connections(user: &User) -> laravel::Result<Vec<Grant>> {
    use laravel::auth::Authorizable;
    user.authorize(crate::ClientPolicy::connections, ()).await?;
    Grant::query()
        .filter(Grant::account.eq(user.id))
        .order_by(Grant::client_id)
        .get()
        .await
}

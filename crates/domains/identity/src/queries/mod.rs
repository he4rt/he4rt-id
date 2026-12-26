use std::collections::HashMap;

use accounts::User;

use crate::{Client, Grant, KeyStatus, Subject};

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

/// Subjects of the accounts that already used an application, by account.
pub async fn subjects(accounts: &[u64]) -> laravel::Result<HashMap<u64, String>> {
    let subjects = Subject::query().filter(Subject::account.is_in(accounts)).get().await?;
    Ok(subjects.into_iter().map(|row| (row.account, row.subject)).collect())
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

pub async fn connections(user: &User) -> laravel::Result<Vec<Grant>> {
    use laravel::auth::Authorizable;
    user.authorize(crate::ClientPolicy::connections, ()).await?;
    Grant::query()
        .filter(Grant::account.eq(user.id))
        .order_by(Grant::client_id)
        .get()
        .await
}

use super::data::{Directory, Entry};
use crate::shared::data::Account;
use accounts::User;
use identity::Activity;
use laravel::session::Session;
use laravel::time::Timestamp;

pub async fn directory(user: User, session: &Session) -> laravel::Result<Directory> {
    let clients = identity::queries::published_by(&user).await?;
    let mut activity = Vec::new();
    if !clients.is_empty() {
        let ids = clients.iter().map(|c| c.client_id.as_str());
        let events = Activity::query()
            .filter(Activity::client_id.is_in(ids))
            .order_by(Activity::id.desc())
            .limit(30)
            .get()
            .await?;
        for event in events {
            activity.push(Entry {
                id: event.id,
                client_id: event.client_id,
                action: event.action,
                occurred_at: Timestamp::from_second(event.occurred_at)?,
            });
        }
    }
    Ok(Directory {
        issuer: laravel::config().app.url.trim_end_matches('/').to_owned(),
        account: Account::from_user(user, session).await?,
        applications: clients.into_iter().map(Into::into).collect(),
        activity,
    })
}

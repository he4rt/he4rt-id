use super::data::{ApplicationPage, ApplicationsPage, CreateApplicationPage, Entry};
use crate::shared::data::Account;
use accounts::User;
use identity::{Client, issuer, queries};
use laravel::session::Session;

pub async fn directory(user: User, session: &Session) -> laravel::Result<ApplicationsPage> {
    let clients = queries::published_by(&user).await?;
    Ok(ApplicationsPage {
        account: Account::from_user(user, session).await?,
        applications: clients.into_iter().map(Into::into).collect(),
    })
}

pub async fn registration(user: User, session: &Session) -> laravel::Result<CreateApplicationPage> {
    let count = queries::published_by(&user).await?.len();
    Ok(CreateApplicationPage {
        account: Account::from_user(user, session).await?,
        issuer: issuer::origin(),
        count,
    })
}

pub async fn details(user: User, client: Client, session: &Session) -> laravel::Result<ApplicationPage> {
    let activity = queries::recent_activity(&client)
        .await?
        .into_iter()
        .map(Entry::try_from)
        .collect::<laravel::Result<_>>()?;
    Ok(ApplicationPage {
        account: Account::from_user(user, session).await?,
        issuer: issuer::origin(),
        application: client.into(),
        activity,
    })
}

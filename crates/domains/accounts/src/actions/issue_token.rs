use laravel::auth::PersonalAccessToken;
use laravel::db;
use laravel::time::ToSpan;

use crate::{User, identity};

pub async fn issue_token(user: &User, name: String) -> laravel::Result<Option<String>> {
    db::transaction(async |_| {
        let current = User::query().lock_for_update().find_or_fail(user.id).await?;
        if current.suspended_at.is_some() || current.identity_version != user.identity_version {
            return Ok(None);
        }
        let token = PersonalAccessToken::create(&current, name)
            .scopes([identity::ACCOUNT_READ])
            .expires_in(30.days())
            .await?;
        Ok(Some(token.plain_text().to_owned()))
    })
    .await
}

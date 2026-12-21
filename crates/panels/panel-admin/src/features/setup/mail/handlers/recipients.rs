use accounts::{User, UserPolicy};
use laravel::prelude::*;

use super::super::{data::Recipient, queries, requests::ListRecipients};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(input): Query<ListRecipients>,
) -> laravel::Result<Json<Vec<Recipient>>> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    Ok(Json(queries::recipients(&input.search).await?))
}

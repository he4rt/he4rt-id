use accounts::{User, UserPolicy};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;

use super::super::{queries, requests::ListOperations};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(filters): Query<ListOperations>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let page = queries::operations(&actor, filters).await?;
    head::merge(Head::new().title("He4rt Admin"));
    Ok(inertia::render("operations/index", page).without_ssr())
}

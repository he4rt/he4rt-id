use accounts::{User, UserPolicy};
use feature_flags::actions::change_flag;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::validation::{InvalidInput, invalid};

use super::super::queries;
use super::super::requests::{ListFlags, StoreFlagChange};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(filters): Query<ListFlags>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let page = queries::list_flags(filters.target).await?;
    head::merge(Head::new().title("Feature flags"));
    Ok(inertia::render("feature-flags/index", page).without_ssr())
}

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    Valid(input): Valid<StoreFlagChange>,
) -> laravel::Result<Redirect> {
    let target = input.user_id;
    if let Err(error) = change_flag(&actor, input.into()).await {
        if error.status() == 422 && error.downcast_ref::<InvalidInput>().is_none() {
            invalid!(value => "A variante não corresponde ao tipo esperado por esta flag.");
        }
        return Err(error);
    }

    let response = redirect!(index).with("status", "Feature flag atualizada.");
    Ok(match target {
        Some(id) => response.with_query([("target", id)]),
        None => response,
    })
}

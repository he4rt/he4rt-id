use accounts::{User, UserPolicy};
use feature_flags::{FlagTarget, actions::change_flag};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::validation::{InvalidInput, invalid};

use super::super::queries;
use super::super::requests::{ListFlags, ReturnFilters, StoreFlagChange};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(filters): Query<ListFlags>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let page = queries::list_flags(filters.target, filters.team).await?;
    head::merge(Head::new().title("Feature flags"));
    Ok(inertia::render("feature-flags/index", page).without_ssr())
}

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    Query(mut filters): Query<ReturnFilters>,
    Valid(input): Valid<StoreFlagChange>,
) -> laravel::Result<Redirect> {
    let target = match change_flag(&actor, input.into()).await {
        Ok(target) => target,
        Err(error) if error.status() == 422 && error.downcast_ref::<InvalidInput>().is_none() => {
            invalid!(value => "A variante não corresponde ao tipo esperado por esta flag.");
        }
        Err(error) => return Err(error),
    };

    match target {
        FlagTarget::Global => {}
        FlagTarget::User(id) => filters.target = Some(id),
        FlagTarget::Team(slug) => filters.team = Some(slug),
    }
    Ok(redirect!(index)
        .with("status", "Feature flag atualizada.")
        .with_query(filters))
}

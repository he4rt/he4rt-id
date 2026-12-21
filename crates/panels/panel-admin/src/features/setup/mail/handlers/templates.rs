use accounts::{User, UserPolicy};
use laravel::container::Inject;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use notifications::mail::templates::Catalog;

use super::super::{queries, requests::ListTemplates};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(input): Query<ListTemplates>,
    catalog: Inject<Catalog>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let page = queries::templates(&catalog, input.template.as_deref(), actor.email)?.or_abort(404)?;
    head::merge(Head::new().title("Modelos de e-mail"));
    Ok(inertia::render("mail/templates", page).without_ssr())
}

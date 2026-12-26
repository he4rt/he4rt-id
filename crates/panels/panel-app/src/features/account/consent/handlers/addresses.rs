use super::super::{data::Address, load, requests::Flow};
use crate::features::home;
use accounts::User;
use identity::{Attempt, authorization};
use laravel::{
    auth::MustVerifyEmail,
    inertia::{self, Page},
    prelude::*,
};

/// The step before a consent that shares an address the member has not confirmed yet.
pub async fn show(
    Authenticated(user): Authenticated<User>,
    Query(Flow { tx }): Query<Flow>,
    request: Request,
) -> laravel::Result<Response> {
    let attempt = load(&request, &tx.or_abort(404)?).await?;
    if user.has_verified_email() {
        return Ok(redirect!(home::show)
            .with_query([("tx", &attempt.flow)])
            .into_response());
    }
    let application = authorization::application(&attempt.client_id).await?.or_abort(404)?;
    Ok(page(&attempt, application.name, &user).into_response())
}

pub(super) fn page(attempt: &Attempt, application: String, user: &User) -> Page {
    inertia::render(
        "consent/address",
        Address {
            tx: &attempt.flow,
            application,
            email: &user.email,
        },
    )
    .without_ssr()
}

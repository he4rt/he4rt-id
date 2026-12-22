use crate::features::account::consent::handlers::{authorizations, decisions};
use laravel::http::middleware::{PreventRequestForgery, Throttle};
use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    route
        .middleware(super::two_factor::require_identity_mode)
        .middleware(Throttle::per_minute(80).bucket("authorize"))
        .group(|route| {
            route.get("/authorize", authorizations::create);
            // OIDC clients may initiate a request by POST. Only the decision changes consent.
            route
                .post("/authorize", authorizations::store)
                .without_middleware::<PreventRequestForgery>();
        });
}
pub fn authenticated(route: &mut Router) {
    route
        .post("/account/consent", decisions::store)
        .middleware(super::two_factor::require_identity_mode);
}

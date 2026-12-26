use crate::features::account::consent::handlers::{addresses, agents, authorizations, decisions};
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
        .middleware(super::two_factor::require_identity_mode)
        .middleware(Throttle::per_minute(30).bucket("mcp-consent"))
        .group(|route| {
            route.get("/mcp/authorize", agents::create);
            route.post("/mcp/authorize", agents::store);
            route.delete("/account/agents/{id}", agents::destroy);
        });
    route
        .middleware(super::two_factor::require_identity_mode)
        .group(|route| {
            route.post("/account/consent", decisions::store);
            route.get("/account/consent/address", addresses::show);
        });
}

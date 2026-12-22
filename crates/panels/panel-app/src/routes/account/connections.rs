use crate::features::account::connections::handlers::connections;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    route
        .middleware(super::two_factor::require_identity_mode)
        .middleware(Throttle::per_minute(8).bucket("withdraw-grants"))
        .group(|route| {
            route.delete("/account/grants/{client_id}", connections::destroy);
        });
}

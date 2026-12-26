use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::verification::handlers::verifications;

pub fn routes(route: &mut Router) {
    route
        .middleware(super::two_factor::require_identity_mode)
        .group(|route| {
            route.get("/verify-email", verifications::show);
            route
                .post("/verify-email", verifications::store)
                .middleware(Throttle::per_minute(3).bucket("verification-links"));
        });
}

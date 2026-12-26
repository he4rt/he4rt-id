use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::verification::handlers::verifications;

pub fn routes(route: &mut Router) {
    route
        .post("/verify-email", verifications::store)
        .middleware(super::two_factor::require_identity_mode)
        .middleware(Throttle::per_minute(3).bucket("verification-links"));
}

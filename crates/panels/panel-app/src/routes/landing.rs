use laravel::prelude::*;

use crate::features::landing::handlers::landing;
use crate::routes::account::two_factor::require_identity_mode;

pub fn routes(route: &mut Router) {
    route.get("/", landing::show);
    route
        .get("/developers", async || laravel::inertia::location("/docs"))
        .middleware(require_identity_mode);
}

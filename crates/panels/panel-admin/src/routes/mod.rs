mod home;

use laravel::auth::Authenticate;
use laravel::inertia;
use laravel::prelude::*;

use crate::shared::middleware::{HandleInertiaRequests, require_admin};

pub fn routes(route: &mut Router) {
    route
        .prefix("/admin")
        .middleware(inertia::middleware(HandleInertiaRequests))
        .middleware(Authenticate)
        .middleware(require_admin)
        .group(|route| {
            home::routes(route);
        });
}

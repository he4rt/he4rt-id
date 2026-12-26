mod documentation;

use laravel::{inertia, prelude::*};

use crate::shared::middleware::HandleInertiaRequests;

pub use documentation::articles::exports;

pub fn routes(route: &mut Router) {
    route
        .middleware(inertia::middleware(HandleInertiaRequests))
        .group(documentation::articles::routes);
}

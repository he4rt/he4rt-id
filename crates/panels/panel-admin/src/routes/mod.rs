mod home;
mod identity;
mod setup;

use laravel::auth::Authenticate;
use laravel::http::{Next, middleware};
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
            identity::operations::routes(route);
            route.middleware(require_starter).group(|route| {
                home::routes(route);
                setup::feature_flags::routes(route);
                setup::mail::routes(route);
                setup::teams::routes(route);
            });
        });
}

/// The ID publishes only its own operations.
#[middleware]
async fn require_starter(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(!accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await)
}

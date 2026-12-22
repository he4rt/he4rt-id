mod account;
mod developers;
mod home;
mod landing;

use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::inertia;
use laravel::prelude::*;

use crate::shared::middleware::HandleInertiaRequests;

pub fn routes(route: &mut Router) {
    route
        .middleware(inertia::middleware(HandleInertiaRequests))
        .group(|route| {
            landing::routes(route);
            route.middleware(RedirectIfAuthenticated).group(|route| {
                account::auth::guests(route);
                account::two_factor::guests(route);
            });

            account::two_factor::identity_proof(route);
            route.prefix("/app").middleware(Authenticate).group(|route| {
                account::auth::authenticated(route);
                account::two_factor::routes(route);
                route
                    .middleware(crate::shared::two_factor::require_verification)
                    .group(|route| {
                        route
                            .middleware(crate::shared::middleware::require_team)
                            .group(home::routes);
                        account::teams::routes(route);
                        account::profile::routes(route);
                        account::connections::routes(route);
                        developers::applications::routes(route);
                    });
                route.fallback(async || laravel::abort(404));
            });

            route.fallback(async || laravel::abort(404));
        });
}

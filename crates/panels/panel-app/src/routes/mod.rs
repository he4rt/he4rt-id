mod account;
mod developers;
mod home;
mod landing;
mod products;

use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::inertia;
use laravel::prelude::*;

use crate::shared::middleware::HandleInertiaRequests;

pub fn routes(route: &mut Router) {
    // A product keeps its own session, so an expired ID session must not redirect its visitors.
    route
        .middleware(inertia::middleware(HandleInertiaRequests))
        .middleware(account::two_factor::require_identity_mode)
        .group(products::routes);
    route
        .middleware(inertia::middleware(HandleInertiaRequests))
        .middleware(crate::features::account::consent::continue_attempt)
        .group(|route| {
            account::consent::routes(route);
            landing::routes(route);
            developers::guide::routes(route);
            route.middleware(RedirectIfAuthenticated).group(|route| {
                account::auth::guests(route);
                account::two_factor::guests(route);
            });

            route.prefix("/app").middleware(Authenticate).group(|route| {
                account::auth::authenticated(route);
                account::two_factor::routes(route);
                route
                    .middleware(crate::shared::two_factor::require_verification)
                    .group(|route| {
                        route
                            .middleware(crate::shared::middleware::require_team)
                            .group(home::routes);
                        route
                            .middleware(account::two_factor::require_starter)
                            .group(account::teams::routes);
                        account::auth::confirmations(route);
                        account::profile::routes(route);
                        account::connections::routes(route);
                        account::consent::authenticated(route);
                        developers::applications::routes(route);
                    });
                route.fallback(async || laravel::abort(404));
            });

            route.fallback(async || laravel::abort(404));
        });
}

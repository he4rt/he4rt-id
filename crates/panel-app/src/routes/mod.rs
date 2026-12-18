mod account;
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
            route.middleware(RedirectIfAuthenticated).group(account::auth::guests);

            route.prefix("/app").middleware(Authenticate).group(|route| {
                home::routes(route);
                account::auth::authenticated(route);
                account::profile::routes(route);
                route.fallback(async || laravel::abort(404));
            });

            route.fallback(async || laravel::abort(404));
        });
}

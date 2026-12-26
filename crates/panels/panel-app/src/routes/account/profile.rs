use laravel::auth::RequirePassword;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::profile::handlers::{
    avatars, devices, factors, other_sessions, passwords, profiles, recovery_codes, sessions, tokens,
};

pub fn routes(route: &mut Router) {
    route.get("/account/profile", profiles::edit);
    route.get("/account/security", passwords::edit);
    route
        .middleware(super::two_factor::require_identity_mode)
        .middleware(RequirePassword::within(10.minutes()))
        .group(|route| {
            route.get("/account/tokens", tokens::index);
            route
                .middleware(Throttle::per_minute(8).bucket("token-changes"))
                .group(|route| {
                    route.post("/account/tokens", tokens::store);
                    route.delete("/account/tokens/{id}", tokens::destroy);
                });
        });
    route
        .middleware(Throttle::per_minute(8).bucket("account-changes"))
        .group(|route| {
            route.put("/account/profile", profiles::update);
            route.put("/account/security", passwords::update);
            route
                .middleware(super::two_factor::require_identity_mode)
                .group(|route| {
                    route.put("/account/avatar", avatars::update);
                    route.delete("/account/sessions/{handle}", devices::destroy);
                    route.delete("/account/sessions", sessions::destroy);
                    route.delete("/account/other-sessions", other_sessions::destroy);
                    route.post("/account/recovery-codes", recovery_codes::store);
                    route.delete("/account/factors/{factor}", factors::destroy);
                });
        });
}

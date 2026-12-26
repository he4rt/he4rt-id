use accounts::flags;
use laravel::feature::RequireFeature;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::auth::handlers::{
    confirmations, password_reset_links, passwords, registrations, sessions,
};

pub fn guests(route: &mut Router) {
    route.get("/login", sessions::create);
    route.post("/login", sessions::store);

    route
        .middleware(RequireFeature::new(flags::registration).otherwise(async || laravel::abort(404)))
        .group(|route| {
            route.get("/register", registrations::create);
            route
                .post("/register", registrations::store)
                .middleware(Throttle::per_minute(5).bucket("registration"));
        });

    route.get("/forgot-password", password_reset_links::create);
    route
        .post("/forgot-password", password_reset_links::store)
        .middleware(Throttle::per_minute(5).bucket("password-links"));
    route.get("/reset-password/{token}", passwords::edit);
    route
        .post("/reset-password", passwords::update)
        .middleware(Throttle::per_minute(5).bucket("password-resets"));
}

pub fn authenticated(route: &mut Router) {
    route.post("/logout", sessions::destroy);
}

pub fn confirmations(route: &mut Router) {
    route
        .middleware(super::two_factor::require_identity_mode)
        .group(|route| {
            route.get("/confirm-password", confirmations::create);
            route.delete("/confirm-password", confirmations::destroy);
            route
                .post("/confirm-password", confirmations::store)
                .middleware(Throttle::per_minute(5).bucket("confirm-password"));
        });
}

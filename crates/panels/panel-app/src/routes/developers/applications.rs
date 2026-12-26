use crate::features::developers::applications::handlers::{applications, profiles, secrets};
use crate::routes::account::two_factor::require_identity_mode;
use laravel::auth::RequirePassword;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

pub fn public(route: &mut Router) {
    route
        .get("/apps/{client_id}", profiles::show)
        .middleware(require_identity_mode);
}

pub fn routes(route: &mut Router) {
    route.middleware(require_identity_mode).group(|route| {
        route.get("/developers", applications::index);
        route.get("/developers/create", applications::create);
        route.get("/developers/{client}", applications::show);
        route
            .middleware(Throttle::per_minute(20).bucket("application-changes"))
            .group(|route| {
                route.post("/developers", applications::store);
                route.put("/developers/{client}/profile", profiles::update);
                route.middleware(RequirePassword::within(10.minutes())).group(|route| {
                    route.post("/developers/{client}/secrets", secrets::store);
                    route.delete("/developers/{client}", applications::destroy);
                });
            });
    });
}

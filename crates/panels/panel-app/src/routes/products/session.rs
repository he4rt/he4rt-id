use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::products::session::handlers::{callbacks, sessions};

pub fn routes(route: &mut Router) {
    route
        .middleware(Throttle::per_minute(80).bucket("product-sessions"))
        .group(|route| {
            route.get("/login", sessions::create);
            route.get("/callback", callbacks::show);
        });
    route.post("/logout", sessions::destroy);
}

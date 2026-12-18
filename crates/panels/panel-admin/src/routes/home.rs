use laravel::prelude::*;

use crate::features::home::handlers::home;

pub fn routes(route: &mut Router) {
    route.get("/", home::show);
}

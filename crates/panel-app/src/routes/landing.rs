use laravel::prelude::*;

use crate::features::landing::handlers::landing;

pub fn routes(route: &mut Router) {
    route.get("/", landing::show);
}

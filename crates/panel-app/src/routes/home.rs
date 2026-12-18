use laravel::prelude::*;

use crate::features::home;

pub fn routes(route: &mut Router) {
    route.get("/", home::show);
}

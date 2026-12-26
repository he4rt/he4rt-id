use laravel::prelude::*;

use crate::features::products::program::handlers::{programs, roles, selections, studios};

pub fn routes(route: &mut Router) {
    route.get("/", programs::show);
    route.put("/selections/{entry}", selections::update);
}

pub fn instructors(route: &mut Router) {
    route.get("/studio", studios::show);
    route.put("/role", roles::update);
}

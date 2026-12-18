use laravel::prelude::*;

use crate::features::setup::feature_flags::handlers::feature_flags;

pub fn routes(route: &mut Router) {
    route.get("/setup/feature-flags", feature_flags::index);
    route.post("/setup/feature-flags", feature_flags::store);
}

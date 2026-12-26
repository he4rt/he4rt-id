use laravel::prelude::*;

use crate::features::developers::guide::handlers::guide;
use crate::routes::account::two_factor::require_identity_mode;

pub fn routes(route: &mut Router) {
    route.get("/developers", guide::show).middleware(require_identity_mode);
}

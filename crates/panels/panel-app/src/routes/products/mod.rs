mod program;
mod session;

use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    for prefix in ["/academy", "/conf"] {
        route.prefix(prefix).group(|route| {
            session::routes(route);
            program::routes(route);
        });
    }
    // Only the Academy has instructors.
    route.prefix("/academy").group(program::instructors);
}

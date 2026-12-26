use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::features::identity::operations::handlers::{
    instructors, keys, operations, reactivations, reviews, suspensions,
};

#[middleware]
async fn require_identity(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await)
}

pub fn routes(route: &mut Router) {
    route.middleware(require_identity).group(|route| {
        route.get("/identity", operations::index);
        route.post("/identity/accounts/{user}/suspensions", suspensions::store);
        route.post("/identity/accounts/{user}/reactivations", reactivations::store);
        route.post("/identity/accounts/{user}/instructor", instructors::store);
        route.delete("/identity/accounts/{user}/instructor", instructors::destroy);
        route.post("/identity/clients/{client}/reviews", reviews::store);
        route.post("/identity/keys", keys::store);
    });
}

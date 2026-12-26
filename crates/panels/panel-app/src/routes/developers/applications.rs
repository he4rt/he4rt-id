use crate::features::developers::applications::handlers::{applications, profiles, secrets};
use laravel::auth::RequirePassword;
use laravel::http::{Next, middleware, middleware::Throttle};
use laravel::prelude::*;

#[middleware]
async fn require_identity(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await)
}

pub fn public(route: &mut Router) {
    route.get("/apps/{client_id}", profiles::show).middleware(require_identity);
}

pub fn routes(route: &mut Router) {
    route.middleware(require_identity).group(|route| {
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

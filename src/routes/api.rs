use accounts::{User, UserPolicy, identity};
use laravel::auth::{Authenticate, RequireScopes};
use laravel::http::middleware::Throttle;
use laravel::prelude::*;
use serde_json::json;

pub fn routes(route: &mut Router) {
    route
        .get("/me", show)
        .middleware(super::identity_only)
        .middleware(Authenticate)
        .middleware(RequireScopes::all([identity::ACCOUNT_READ]))
        .middleware(Throttle::per_minute(60).bucket("personal-account"));
}

async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Response> {
    user.authorize(UserPolicy::read_account, ()).await?;
    Ok(Json(json!({"id":user.id, "name":user.name})).with_header("cache-control", "no-store"))
}

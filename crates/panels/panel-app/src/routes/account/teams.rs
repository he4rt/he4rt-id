use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::teams::handlers::{current, members, membership, ownership, teams};
use crate::shared::middleware::require_team;

pub fn routes(route: &mut Router) {
    route.get("/teams/create", teams::create);
    route
        .post("/teams", teams::store)
        .middleware(Throttle::per_minute(10).bucket("teams"));
    route.put("/teams/{team}/current", current::update);
    route.middleware(require_team).group(|route| {
        route.get("/teams/{team}", teams::show);
        route.put("/teams/{team}", teams::update);
        route.delete("/teams/{team}", teams::destroy);
        route
            .post("/teams/{team}/members", members::store)
            .middleware(Throttle::per_minute(10).bucket("team-members"));
        route.delete("/teams/{team}/members", members::destroy);
        route.post("/teams/{team}/ownership", ownership::store);
        route.delete("/teams/{team}/membership", membership::destroy);
    });
}

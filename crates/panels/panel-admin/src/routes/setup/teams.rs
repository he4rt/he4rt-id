use laravel::prelude::*;
use laravel::routing::resource;

use crate::features::setup::teams::handlers::{members, ownership, teams};

pub fn routes(route: &mut Router) {
    resource!(teams::{index, create, store, show, update, destroy});
    route.post("/teams/{team}/members", members::store);
    route.delete("/teams/{team}/members", members::destroy);
    route.post("/teams/{team}/ownership", ownership::store);
}

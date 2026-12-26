//! Public guides and API reference for community applications using He4rt ID.

mod features;
mod routes;
mod shared;

use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

pub struct PanelDocsServiceProvider;

impl ServiceProvider for PanelDocsServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.views().namespace("panel-docs", laravel::embed!("resources/views"));
        app.routing().routes(routes::exports);
        app.routing().web(routes::routes);
        app.discover(env!("CARGO_CRATE_NAME"));
    }
}

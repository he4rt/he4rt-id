pub mod features;
pub mod flags;
mod routes;
mod shared;

use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

pub struct PanelAppServiceProvider;

impl ServiceProvider for PanelAppServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.views().namespace("panel-app", laravel::embed!("resources/views"));
        app.routing().web(routes::routes);
        app.discover(env!("CARGO_CRATE_NAME"));
    }
}

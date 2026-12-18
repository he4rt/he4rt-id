pub mod features;
mod routes;
mod shared;

use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

pub struct PanelAdminServiceProvider;

impl ServiceProvider for PanelAdminServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.views().namespace("panel-admin", laravel::embed!("resources/views"));
        app.routing().web(routes::routes);
        app.discover(env!("CARGO_CRATE_NAME"));
    }
}

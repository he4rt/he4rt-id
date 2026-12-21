use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

pub struct BetterMailServiceProvider;

impl ServiceProvider for BetterMailServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
        crate::templates::configure(app.views());
    }
}

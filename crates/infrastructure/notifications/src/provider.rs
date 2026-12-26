use laravel::config::{Config, Env, Section};
use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

#[derive(Clone, Section)]
pub(crate) struct MailStorage {
    #[env("MAIL_ATTACHMENTS_DISK", default = "local")]
    pub disk: String,
}

pub struct NotificationsServiceProvider;

impl ServiceProvider for NotificationsServiceProvider {
    fn config(&self, config: &mut Config, env: &Env) {
        config.discover(env!("CARGO_CRATE_NAME"), env);
    }

    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
        crate::mail::templates::configure(app.views());
    }
}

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
        #[cfg(unix)]
        config.mail.add_mailer(
            "he4rt-local",
            laravel::config::mail::MailerConfig::custom("he4rt-local"),
        );
    }

    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
        crate::mail::templates::configure(app.views());
        #[cfg(unix)]
        app.mail().extend("he4rt-local", async |app, _| {
            crate::mail::local::PrivateMailbox::from_config(app.config())
        });
    }
}

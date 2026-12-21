use std::sync::Arc;

use laravel::config::mail::{MailerConfig, Resend as ResendConfig};
use laravel::config::{Config, Env, Section};
use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;
use notifications::mail::TrackingTransport;
use notifications::mail::contracts::MailProvider;

use crate::Resend;

#[derive(Clone, Section)]
pub struct Settings {
    #[env("RESEND_WEBHOOK_SECRET", default = "")]
    pub secret: String,
    #[env("RESEND_API_KEY", default = "")]
    pub key: String,
}

pub struct ResendServiceProvider;

impl ServiceProvider for ResendServiceProvider {
    fn config(&self, config: &mut Config, env: &Env) {
        config.discover(env!("CARGO_CRATE_NAME"), env);
        config.mail.add_mailer(
            "better-mail",
            MailerConfig::custom("better-mail").settings(ResendConfig::from_env(env)),
        );
    }

    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
        app.mail().extend("better-mail", async |_, mailer| {
            let settings = mailer.settings::<ResendConfig>()?.clone();
            Ok(TrackingTransport::new("resend", crate::transport::Delivery(settings)))
        });
        app.singleton_as(async |app| {
            let settings = app.config().section::<Settings>();
            Ok(Arc::new(Resend::new(&settings.key)) as Arc<dyn MailProvider>)
        });
    }
}

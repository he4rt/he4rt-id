use std::sync::Arc;

use laravel::config::{Config, Env, Section};
use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;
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
    }

    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
        app.singleton_as(async |app| {
            let settings = app.config().section::<Settings>();
            Ok(Arc::new(Resend::new(&settings.key)) as Arc<dyn MailProvider>)
        });
    }
}

use laravel::config::{Config, Env, Section};
use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;
use subtle::ConstantTimeEq;

#[derive(Clone, Section)]
pub(crate) struct Settings {
    #[env("HE4RT_SOCKET", default = "")]
    pub socket: String,
    #[env("HE4RT_GATEWAY_TOKEN", default = "")]
    token: String,
}

pub fn accepts(token: &str) -> bool {
    let config = laravel::config();
    let expected = &config.section::<Settings>().token;
    expected.len() == 64 && bool::from(expected.as_bytes().ct_eq(token.as_bytes()))
}

pub struct He4rtServiceProvider;

impl ServiceProvider for He4rtServiceProvider {
    fn config(&self, config: &mut Config, env: &Env) {
        config.discover(env!("CARGO_CRATE_NAME"), env);
    }
    fn register(&self, app: &mut Registrar) {
        app.discover(env!("CARGO_CRATE_NAME"));
    }
}

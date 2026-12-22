use laravel::inertia::{self, Props, RootPage, props};
use laravel::prelude::*;
use laravel::view::Html;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn configure(&self, config: inertia::Config) -> inertia::Config {
        // A login redirect can arrive from the other React bundle, even with the same Vite manifest.
        let version = format!("admin-{}", config.current_version());
        config.version(version).encrypt_history(true)
    }

    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        Ok(props! {
            name => laravel::config().app.name.clone(),
            he4rtId => accounts::identity::enabled(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        page.view("panel-admin::app").render()
    }

    fn error_page(&self) -> Option<&str> {
        Some("error/index")
    }
}

use laravel::inertia::{self, Props, RootPage, props};
use laravel::prelude::*;
use laravel::view::Html;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }

    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        Ok(props! {
            name => laravel::config().app.name.clone(),
            he4rtId => crate::shared::two_factor::identity_mode(),
            signedIn => request.authenticated().await?,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        page.view("panel-app::app").render()
    }

    fn error_page(&self) -> Option<&str> {
        Some("error/index")
    }
}

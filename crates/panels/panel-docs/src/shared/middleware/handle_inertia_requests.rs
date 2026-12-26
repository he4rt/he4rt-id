use laravel::inertia::{self, Props, RootPage, props};
use laravel::prelude::*;
use laravel::view::Html;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn configure(&self, config: inertia::Config) -> inertia::Config {
        let version = format!("docs-{}", config.current_version());
        config.version(version)
    }

    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        Ok(props! { name => laravel::config().app.name.clone() })
    }

    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        page.view("panel-docs::app").render()
    }

    fn error_page(&self) -> Option<&str> {
        Some("error/index")
    }
}

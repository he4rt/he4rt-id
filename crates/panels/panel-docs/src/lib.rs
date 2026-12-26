//! Public guides and API reference for community applications using He4rt ID.

mod features;
mod routes;
mod shared;

use features::documentation::articles::articles;
use identity_mcp::{Guide, Guides};
use laravel::container::Registrar;
use laravel::foundation::ServiceProvider;

pub struct PanelDocsServiceProvider;

impl ServiceProvider for PanelDocsServiceProvider {
    fn register(&self, app: &mut Registrar) {
        app.views().namespace("panel-docs", laravel::embed!("resources/views"));
        app.singleton(async |app| {
            let origin = app.config().app.url.trim_end_matches('/');
            let guides = articles().map(|article| Guide {
                uri: format!("{origin}{}", article.markdown_path()),
                title: article.title,
                description: article.description,
                markdown: article.markdown(),
            });
            Ok(Guides(guides.collect()))
        });
        app.routing().routes(routes::exports);
        app.routing().web(routes::routes);
        app.discover(env!("CARGO_CRATE_NAME"));
    }
}

use laravel::prelude::*;

use crate::features::documentation::articles::{articles, handlers};

pub fn routes(route: &mut Router) {
    for article in articles() {
        route.get(&article.path(), move || handlers::articles::show(article));
    }
    route.prefix("/docs").group(|route| {
        route.fallback(async || laravel::abort(404));
    });
}

pub fn exports(route: &mut Router) {
    route.get("/llms.txt", handlers::exports::index);
    route.get("/llms-full.txt", handlers::exports::show);
    route.get("/docs/sitemap.xml", handlers::sitemap::index);
    for article in articles() {
        route.get(&article.markdown_path(), move || handlers::markdown::show(article));
        if article.slug == "index" {
            route.get("/docs.md", move || handlers::markdown::show(article));
        }
    }
}

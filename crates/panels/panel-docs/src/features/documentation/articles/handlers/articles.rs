use laravel::head::{self, Head, Link};
use laravel::inertia::{self, Page};

use super::super::data::{Article, ArticlePage, NAVIGATION};

pub async fn show(article: &'static Article) -> Page {
    head::merge(
        Head::new()
            .title(article.title)
            .description(article.description)
            .canonical()
            .link(Link::new("alternate", article.markdown_path()).attr("type", "text/markdown")),
    );
    inertia::render(
        "articles/show",
        ArticlePage {
            slug: article.slug,
            navigation: NAVIGATION,
            markdown: article.markdown(),
        },
    )
    .without_ssr()
}

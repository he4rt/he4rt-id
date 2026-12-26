use laravel::prelude::*;

use super::super::data::Article;

pub async fn show(article: &'static Article) -> Response {
    article
        .markdown()
        .with_header("content-type", "text/markdown; charset=utf-8")
}

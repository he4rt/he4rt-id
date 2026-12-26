use std::fmt::Write;

use laravel::prelude::*;

use super::super::articles;

pub async fn index() -> Response {
    let origin = laravel::config()
        .app
        .url
        .trim_end_matches('/')
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;");
    let mut output = String::from(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
    );
    for article in articles() {
        writeln!(output, "  <url><loc>{origin}{}</loc></url>", article.path()).unwrap();
    }
    output.push_str("</urlset>\n");
    output.with_header("content-type", "application/xml; charset=utf-8")
}

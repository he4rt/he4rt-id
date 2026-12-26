#[path = "build/markdown.rs"]
mod markdown;

use serde::Deserialize;
use std::collections::HashSet;
use std::fmt::Write;
use std::fs;
use std::path::Path;

#[derive(Deserialize)]
struct Section {
    title: String,
    pages: Vec<Article>,
}

#[derive(Deserialize)]
struct Article {
    slug: String,
    title: String,
    description: String,
}

fn main() {
    println!("cargo::rerun-if-changed=resources/markdown");
    let source = Path::new("resources/markdown");
    let contents = fs::read(source.join("navigation.json")).unwrap();
    let navigation: Vec<Section> = serde_json::from_slice(&contents).unwrap();
    let mut published = HashSet::new();
    let mut catalog = String::from("&[");
    for Section { title, pages } in navigation {
        writeln!(catalog, "Section {{ title: {title:?}, pages: &[").unwrap();
        for Article {
            slug,
            title,
            description,
        } in pages
        {
            assert!(
                slug.split('/').all(|part| !part.is_empty()
                    && part
                        .bytes()
                        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')),
                "invalid documentation slug: {slug}"
            );
            assert!(published.insert(slug.clone()), "duplicate documentation slug: {slug}");
            let path = source.join(format!("{slug}.mdx"));
            let mdx = fs::read_to_string(&path).unwrap_or_else(|error| panic!("{}: {error}", path.display()));
            let body = markdown::render(&mdx);
            let markdown = format!("# {title}\n\n{description}\n\n{body}");
            writeln!(
                catalog,
                "Article {{ slug: {slug:?}, title: {title:?}, description: {description:?}, markdown: {markdown:?} }},"
            )
            .unwrap();
        }
        catalog.push_str("]},");
    }
    assert!(published.contains("index"), "missing documentation index");
    catalog.push(']');
    let out = std::env::var_os("OUT_DIR").unwrap();
    fs::write(Path::new(&out).join("navigation.rs"), catalog).unwrap();
}

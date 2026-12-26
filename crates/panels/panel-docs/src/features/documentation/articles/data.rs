use serde::Serialize;

pub const NAVIGATION: &[Section] = include!(concat!(env!("OUT_DIR"), "/navigation.rs"));

pub fn articles() -> impl Iterator<Item = &'static Article> {
    NAVIGATION.iter().flat_map(|section| section.pages)
}

#[derive(Serialize)]
pub struct Section {
    pub title: &'static str,
    pub pages: &'static [Article],
}

#[derive(Serialize)]
pub struct Article {
    pub slug: &'static str,
    pub title: &'static str,
    pub description: &'static str,
    #[serde(skip)]
    markdown: &'static str,
}

impl Article {
    pub fn markdown(&self) -> String {
        self.markdown.replace(
            "]({origin}/",
            &format!("]({}/", laravel::config().app.url.trim_end_matches('/')),
        )
    }

    pub fn path(&self) -> String {
        match self.slug {
            "index" => "/docs".to_owned(),
            slug => format!("/docs/{slug}"),
        }
    }

    pub fn markdown_path(&self) -> String {
        format!("/docs/{}.md", self.slug)
    }
}

#[derive(Serialize)]
pub struct ArticlePage {
    pub slug: &'static str,
    pub navigation: &'static [Section],
    pub markdown: String,
}

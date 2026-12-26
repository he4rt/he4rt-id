use laravel::testing::prelude::*;
use panel_docs::PanelDocsServiceProvider;

fn create() -> Application {
    app::testing::configure()
        .with_envs([("APP_URL", "https://id.he4rt.test/")])
        .with_providers(|providers| {
            providers.add(PanelDocsServiceProvider);
        })
        .create()
}

#[laravel::test(app = create)]
async fn members_can_read_and_copy_the_same_article_without_signing_in(app: Application) {
    let raw = app.get("/docs/quickstart.md").await;
    raw.assert_ok()
        .assert_header("content-type", "text/markdown; charset=utf-8")
        .assert_header_missing("set-cookie")
        .assert_see("# Primeiro login")
        .assert_see("### 1.")
        .assert_see("](https://id.he4rt.test/docs/apps/registro.md)")
        .assert_see("](https://id.he4rt.test/app/developers)")
        .assert_see("```json")
        .assert_dont_see("<Step");
    app.get("/docs/quickstart")
        .await
        .assert_ok()
        .assert_see_html("rel=\"alternate\"")
        .assert_see_html("/docs/quickstart.md")
        .assert_inertia()
        .component("articles/show")
        .equals("slug", "quickstart")
        .equals("markdown", raw.text())
        .has("navigation.0.title")
        .equals("navigation.0.pages.0.slug", "index")
        .has("navigation.0.pages.0.title")
        .has("navigation.0.pages.0.description")
        .missing("navigation.0.pages.0.markdown");
}

#[laravel::test(app = create)]
async fn discovery_covers_published_pages_and_their_plain_markdown(app: Application) {
    let index = app.get("/llms.txt").await;
    index
        .assert_ok()
        .assert_header_contains("content-type", "text/plain")
        .assert_see("https://id.he4rt.test/llms-full.txt")
        .assert_see_in_order(&[
            "https://id.he4rt.test/docs/index.md",
            "https://id.he4rt.test/docs/quickstart.md",
            "https://id.he4rt.test/docs/apps/registro.md",
        ]);
    app.get("/docs/api/discovery.md")
        .await
        .assert_ok()
        .assert_see_in_order(&[
            "`GET /.well-known/openid-configuration`",
            "**cURL**",
            "```bash",
            "**HTTP**",
            "```http",
        ]);
    let sitemap = app.get("/docs/sitemap.xml").await;
    sitemap
        .assert_ok()
        .assert_header_contains("content-type", "application/xml")
        .assert_see_html("<loc>https://id.he4rt.test/docs</loc>")
        .assert_see_html("<loc>https://id.he4rt.test/docs/apps/registro</loc>")
        .assert_dont_see(".md");
    let full = app.get("/llms-full.txt").await;
    full.assert_ok()
        .assert_header_contains("content-type", "text/plain")
        .assert_see_in_order(&["# Conheça o He4rt ID", "# Primeiro login", "# Cadastre a aplicação"])
        .assert_dont_see("<Callout")
        .assert_dont_see("<CodeTab")
        .assert_dont_see("<Endpoint")
        .assert_dont_see("<Parameters")
        .assert_dont_see("<CardGrid")
        .assert_dont_see("<Response")
        .assert_dont_see("<Diagram")
        .assert_see("**HTTP 200**")
        .assert_see("```mermaid")
        .assert_see("| `grant_type` | `authorization_code` |");
    let home = app.get("/docs").await;
    home.assert_ok().assert_inertia().equals("slug", "index");
    let raw = app.get("/docs/index.md").await;
    assert_eq!(raw.text(), app.get("/docs.md").await.assert_ok().text());
    for group in home.assert_inertia().prop("navigation").unwrap().as_array().unwrap() {
        for page in group["pages"].as_array().unwrap() {
            let slug = page["slug"].as_str().unwrap();
            let path = format!("/docs/{slug}.md");
            index.assert_see(&path);
            let article = app.get(&path).await;
            article.assert_ok();
            full.assert_see_html(&article.text());
        }
    }
}

#[laravel::test(app = create)]
async fn unlisted_files_and_unknown_articles_are_not_public(app: Application) {
    for path in [
        "/docs/navigation.json",
        "/docs/index.mdx",
        "/docs/unknown",
        "/docs/unknown.md",
    ] {
        app.get(path)
            .await
            .assert_not_found()
            .assert_inertia()
            .component("error/index")
            .equals("error.status", 404);
    }
}

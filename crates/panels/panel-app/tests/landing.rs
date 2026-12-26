mod common;

use accounts::User;
use common::create;
use laravel::testing::prelude::*;

#[laravel::test(app = create)]
async fn the_landing_page_renders(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("landing/index")
        .equals("signedIn", false)
        .equals("flags.registrationEnabled", true)
        .missing("flags.compactDashboard");
}

#[laravel::test(app = create)]
async fn the_landing_page_links_members_to_their_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("landing/index")
        .equals("signedIn", true)
        .missing("account");

    Ok(())
}

#[laravel::test(app = create)]
async fn an_unknown_url_renders_the_error_page(app: Application) {
    let page = app.get("/nada").await;
    page.assert_not_found().assert_head().meta("robots", "noindex");
    page.assert_inertia()
        .component("error/index")
        .equals("error.status", 404);
}

fn identity() -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("HE4RT_ID_LOCAL_PASSWORD_ONLY", "true"),
            ("APP_URL", "https://id.he4rt.test"),
        ])
        .with_providers(|providers| {
            providers.add(panel_app::PanelAppServiceProvider);
        })
        .create()
}

#[laravel::test(app = identity)]
async fn old_developer_links_open_the_documentation_panel(app: Application) {
    app.get("/developers").await.assert_redirect_to("/docs");
    let home = app.get("/").await;
    app.get("/developers")
        .header("x-inertia", "true")
        .header("x-inertia-version", home.assert_inertia().page().version.as_str())
        .await
        .assert_status(409)
        .assert_header("x-inertia-location", "/docs");
}

#[laravel::test(app = identity)]
async fn the_identity_landing_page_presents_the_issuer(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("landing/identity")
        .equals("issuer", "https://id.he4rt.test")
        .equals("signedIn", false)
        .equals("flags.registrationEnabled", true);
}

#[laravel::test(app = identity)]
async fn a_guest_who_came_to_build_an_app_continues_in_developers(app: Application) {
    for (query, page) in [
        ("?start=app", "/app/developers"),
        ("?start=https://evil.example", "/app"),
        ("", "/app"),
    ] {
        let email = format!("lua{}@example.com", query.len());
        let registration = app
            .post(format!("/register{query}"))
            .form([
                ("name", "Lua"),
                ("email", &email),
                ("password", "private-example"),
                ("password_confirmation", "private-example"),
            ])
            .await;
        registration.assert_redirect_to("/app").assert_authenticated();

        let home = app.get("/app").with_cookies_from(&registration).await;
        if page == "/app" {
            home.assert_ok();
        } else {
            home.assert_redirect_to(page);
        }
    }
}

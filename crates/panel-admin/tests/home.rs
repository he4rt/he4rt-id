use app::domains::accounts::User;
use laravel::testing::prelude::*;
use panel_admin::PanelAdminServiceProvider;

fn create() -> Application {
    app::testing::configure()
        .with_providers(|providers| {
            providers.add(PanelAdminServiceProvider);
        })
        .create()
}

#[laravel::test(app = create)]
async fn a_guest_cannot_open_the_panel(app: Application) {
    app.get("/admin").await.assert_unauthorized();
}

#[laravel::test(app = create)]
async fn an_admin_opens_the_home(app: Application) -> laravel::Result<()> {
    let user = User::factory().admin().create().await?;

    app.get("/admin")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("home/index")
        .equals("accounts", 1);

    Ok(())
}

#[laravel::test(app = create)]
async fn a_regular_user_cannot_open_the_panel(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.get("/admin").acting_as(&user).await.assert_forbidden();
    Ok(())
}

#[laravel::test(app = create)]
async fn a_visit_from_the_login_bundle_requests_a_full_page_load(app: Application) -> laravel::Result<()> {
    let user = User::factory().admin().create().await?;
    app.get("/admin")
        .acting_as(&user)
        .header("x-inertia", "true")
        .await
        .assert_status(409)
        .assert_header_contains("x-inertia-location", "/admin")
        .assert_header_contains("x-inertia-version", "admin-");
    Ok(())
}

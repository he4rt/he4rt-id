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

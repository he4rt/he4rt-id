mod common;

use app::domains::accounts::User;
use common::create;
use laravel::testing::prelude::*;

#[laravel::test(app = create)]
async fn the_entire_app_prefix_requires_a_session(app: Application) {
    for path in ["/app", "/app/nested/path", "/app/login"] {
        app.get(path).await.assert_redirect_to("/login");
        app.get(path)
            .header("accept", "application/json")
            .await
            .assert_unauthorized();
    }
    app.get("/application").await.assert_not_found();
}

#[laravel::test(app = create)]
async fn the_home_shares_only_the_public_fields_of_the_current_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/app")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("home/index")
        .equals("account.name", &user.name)
        .equals("account.email", &user.email)
        .has("account.createdAt")
        .equals("account.canAdmin", false)
        .missing("account.is_admin")
        .missing("account.remember_token")
        .missing("account.password")
        .missing("account.rememberToken")
        .missing("account.id");

    for path in [
        "/app/login",
        "/app/register",
        "/app/forgot-password",
        "/app/reset-password/token",
        "/app/admin",
    ] {
        app.get(path).acting_as(&user).await.assert_not_found();
    }

    Ok(())
}

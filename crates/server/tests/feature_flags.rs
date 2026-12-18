#![cfg(all(feature = "panel-app", feature = "panel-admin"))]

use accounts::User;
use laravel::testing::prelude::*;

const FLAGS: &str = "/admin/setup/feature-flags";

fn create() -> Application {
    app::testing::configure()
        .with_envs([("FEATURE_STORE", "database")])
        .with_providers(|providers| {
            providers.add(panel_app::PanelAppServiceProvider);
            providers.add(panel_admin::PanelAdminServiceProvider);
        })
        .create()
}

#[laravel::test(app = create)]
async fn admin_changes_reach_the_app_at_the_selected_scope(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let selected = User::factory().create().await?;
    let other = User::factory().create().await?;

    app.get("/app")
        .acting_as(&selected)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("flags.compactDashboard", false);

    app.post(FLAGS)
        .acting_as(&admin)
        .form([
            ("name", "panel_app.compact_dashboard"),
            ("user_id", &selected.id.to_string()),
            ("operation", "activate"),
        ])
        .await
        .assert_redirect_to(format!("{FLAGS}?target={}", selected.id));

    for (user, compact) in [(&selected, true), (&other, false)] {
        app.get("/app")
            .acting_as(user)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("flags.compactDashboard", compact);
    }

    app.get("/register").await.assert_ok();
    app.post(FLAGS)
        .acting_as(&admin)
        .form([("name", "accounts.registration"), ("operation", "deactivate")])
        .await
        .assert_redirect_to(FLAGS);
    app.get("/register").await.assert_not_found();

    app.post(FLAGS)
        .acting_as(&admin)
        .form([("name", "accounts.registration"), ("operation", "forget")])
        .await
        .assert_redirect_to(FLAGS);
    app.get("/register")
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/register");

    Ok(())
}

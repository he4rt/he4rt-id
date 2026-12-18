mod common;

use accounts::User;
use common::create;
use laravel::feature;
use laravel::testing::prelude::*;
use teams::Team;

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
    let team = Team::factory().for_(Team::owner, &user).create().await?;

    app.get("/app")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("home/index")
        .equals("flags.compactDashboard", false)
        .missing("flags.registrationEnabled")
        .equals("account.name", &user.name)
        .has_count("account.teams", 1)
        .equals("account.teams.0.id", team.id)
        .equals("account.currentTeam.id", team.id)
        .equals("account.currentTeam.name", &team.name)
        .equals("account.currentTeam.slug", &team.slug)
        .equals("account.currentTeam.color", &team.color)
        .missing("account.currentTeam.owner_id")
        .missing("account.currentTeam.owner")
        .missing("account.teams.0.members")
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

#[laravel::test(app = create)]
async fn compact_dashboard_is_scoped_to_the_current_user(app: Application) -> laravel::Result<()> {
    let selected = User::factory().create().await?;
    let other = User::factory().create().await?;
    feature::fake_using(panel_app::flags::compact_dashboard, move |user| user.id == selected.id);

    for (user, compact) in [(&selected, true), (&other, false)] {
        Team::factory().for_(Team::owner, user).create().await?;
        app.get("/app")
            .acting_as(user)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("flags.compactDashboard", compact)
            .equals("account.email", &user.email);
    }

    Ok(())
}

#![cfg(all(feature = "panel-app", feature = "panel-admin"))]

use accounts::User;
use laravel::testing::prelude::*;
use teams::{Actor, Team, actions::add_member};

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
    let team = Team::factory().for_(Team::owner, &selected).create().await?;
    add_member(Actor::Owner(&selected), &team, &other.email).await?;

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

#[laravel::test(app = create)]
async fn admin_directory_rollout_applies_only_to_members_in_the_selected_team(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let selected = Team::factory().for_(Team::owner, &owner).create().await?;
    let other = Team::factory().for_(Team::owner, &owner).create().await?;
    for team in [&selected, &other] {
        add_member(Actor::Owner(&owner), team, &member.email).await?;
    }

    for (operation, visible) in [("activate", true), ("deactivate", false)] {
        app.post(FLAGS)
            .acting_as(&admin)
            .form([
                ("name", "teams.member_directory"),
                ("team_id", &selected.id.to_string()),
                ("operation", operation),
            ])
            .await
            .assert_redirect_to(format!("{FLAGS}?team={}", selected.slug));

        for (team, enabled) in [(&selected, visible), (&other, false)] {
            app.get(format!("/app/teams/{}", team.id))
                .acting_as(&member)
                .with_session(json!({"current_team_id": team.id}))
                .await
                .assert_ok()
                .assert_inertia()
                .equals("flags.memberDirectory", enabled)
                .equals("canManage", false)
                .has_count("members", if enabled { 2 } else { 0 });
        }
        app.get(format!("/app/teams/{}", selected.id))
            .acting_as(&admin)
            .with_session(json!({"current_team_id": selected.id}))
            .await
            .assert_not_found();
    }
    Ok(())
}

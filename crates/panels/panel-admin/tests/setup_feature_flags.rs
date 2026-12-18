mod common;

use accounts::User;
use common::create;
use laravel::feature::flag;
use laravel::testing::prelude::*;
use serde_json::json;
use teams::Team;

const FLAGS: &str = "/admin/setup/feature-flags";

#[flag(name = "test.variant")]
fn variant(_user: &User) -> Option<String> {
    Some("control".into())
}

#[flag(name = "test.json")]
fn custom_json() -> Option<serde_json::Value> {
    None
}

#[laravel::test(app = create)]
async fn only_admins_can_read_or_change_flags(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let input = [("name", "accounts.registration"), ("operation", "deactivate")];

    app.get(FLAGS).await.assert_unauthorized();
    app.post(FLAGS).form(input).await.assert_unauthorized();
    app.get(FLAGS).acting_as(&user).await.assert_forbidden();
    app.post(FLAGS).acting_as(&user).form(input).await.assert_forbidden();
    app.assert_database_count("features", 0).await;
    app.assert_database_count("flag_changes", 0).await;
    Ok(())
}

#[laravel::test(app = create)]
async fn looking_up_a_user_does_not_assign_any_flags(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory()
        .state(|user, _| user.email("member@example.org"))
        .create()
        .await?;

    for target in ["MEMBER%40example.org".to_owned(), user.id.to_string()] {
        app.get(format!("{FLAGS}?target={target}"))
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_inertia()
            .component("feature-flags/index")
            .equals(
                "selectedUser",
                json!({"id": user.id, "email": user.email, "name": user.name}),
            )
            .contains(
                "flags",
                json!({"name": "accounts.registration", "scope": {"value": "global", "label": "Global · Todos"}, "rich": false}),
            )
            .contains(
                "flags",
                json!({"name": "test.variant", "scope": {"value": "user", "label": "Usuário"}, "rich": true}),
            )
            .has_count("changes", 0);
    }
    for target in ["member", "unknown%40example.org", "18446744073709551615"] {
        app.get(format!("{FLAGS}?target={target}"))
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("selectedUser", None::<u64>);
    }
    app.assert_database_count("features", 1).await;
    app.assert_database_has("features", json!({ "name": "accounts.two_factor" }))
        .await;
    Ok(())
}

#[laravel::test(app = create)]
async fn looking_up_a_team_by_slug_never_assigns_a_flag(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let team = Team::factory()
        .state(|team, _| team.slug("equipe-azul"))
        .create()
        .await?;
    let verified = json!({ "two_factor": { "verified_user": admin.id } });
    app.get(format!("{FLAGS}?team=EQUIPE-AZUL&target={}", admin.id))
        .acting_as(&admin)
        .with_session(&verified)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("team", "equipe-azul")
        .equals(
            "selectedTeam",
            json!({"id": team.id, "name": team.name, "slug": team.slug}),
        )
        .equals("selectedUser.id", admin.id)
        .missing("selectedTeam.ownerId")
        .contains(
            "flags",
            json!({"name": "teams.member_directory", "scope": {"value": "team", "label": "Equipe"}, "rich": false}),
        );
    for slug in ["equipe", "inexistente"] {
        app.get(format!("{FLAGS}?team={slug}"))
            .acting_as(&admin)
            .with_session(&verified)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("selectedTeam", None::<u64>);
    }
    app.assert_database_count("features", 0).await;
    app.assert_database_count("flag_changes", 0).await;
    Ok(())
}

#[laravel::test(app = create)]
async fn a_team_assignment_uses_its_id_and_redirects_to_the_current_slug(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let team = Team::factory().create().await?;
    let other = Team::factory().create().await?;
    let url = format!("{FLAGS}?target={}&team={}", admin.id, team.slug);
    app.post(format!("{FLAGS}?target={}&team={}", admin.id, other.slug))
        .acting_as(&admin)
        .form([
            ("name", "teams.member_directory"),
            ("operation", "activate"),
            ("team_id", &team.id.to_string()),
        ])
        .await
        .assert_redirect_to(&url);
    app.get(&url)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .contains(
            "flags",
            json!({"name": "teams.member_directory", "scope": {"value": "team", "label": "Equipe"}, "rich": false, "value": true}),
        )
        .has_count("changes", 1)
        .equals("changes.0.teamId", team.id)
        .equals("changes.0.actorId", admin.id)
        .equals("changes.0.userId", None::<u64>)
        .equals("changes.0.operation", "activate")
        .missing("changes.0.value");
    app.get(format!("{FLAGS}?team={}", other.slug))
        .acting_as(&admin)
        .await
        .assert_inertia()
        .contains(
            "flags",
            json!({"name": "teams.member_directory", "scope": {"value": "team", "label": "Equipe"}, "rich": false}),
        );
    Ok(())
}

#[laravel::test(app = create)]
async fn missing_unknown_and_ambiguous_team_targets_are_rejected(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let team = Team::factory().create().await?;
    for (name, team_id, user_id) in [
        ("teams.member_directory", None, None),
        ("teams.member_directory", Some(team.id + 100), None),
        ("teams.member_directory", Some(team.id), Some(admin.id)),
        ("accounts.registration", Some(team.id), None),
    ] {
        app.post(FLAGS)
            .acting_as(&admin)
            .with_session(json!({ "two_factor": { "verified_user": admin.id } }))
            .json(json!({ "name": name, "team_id": team_id, "user_id": user_id, "operation": "activate" }))
            .await
            .assert_invalid(&["team_id"]);
    }
    app.assert_database_count("features", 0).await;
    app.assert_database_count("flag_changes", 0).await;
    Ok(())
}

#[laravel::test(app = create)]
async fn the_page_shows_stored_values_and_an_audit_trail_without_variant_contents(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let target = format!("{FLAGS}?target={}", user.id);

    app.post(FLAGS)
        .acting_as(&admin)
        .form([("name", "accounts.registration"), ("operation", "deactivate")])
        .await
        .assert_redirect_to(FLAGS);
    app.post(FLAGS)
        .acting_as(&admin)
        .form([
            ("name", "test.variant"),
            ("user_id", &user.id.to_string()),
            ("operation", "variant"),
            ("value", r#""green""#),
        ])
        .await
        .assert_redirect_to(&target);

    app.get(&target)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .contains(
            "flags",
            json!({"name": "accounts.registration", "scope": {"value": "global", "label": "Global · Todos"}, "rich": false, "value": false}),
        )
        .contains(
            "flags",
            json!({"name": "test.variant", "scope": {"value": "user", "label": "Usuário"}, "rich": true, "value": "green"}),
        )
        .has_count("changes", 2)
        .equals("changes.0.actorId", admin.id)
        .equals("changes.0.userId", user.id)
        .equals("changes.0.operation", "variant")
        .has("changes.0.createdAt")
        .missing("changes.0.value")
        .equals("changes.1.name", "accounts.registration")
        .equals("changes.1.userId", None::<u64>);

    app.get(FLAGS).acting_as(&admin).await.assert_inertia().contains(
        "flags",
        json!({"name": "test.variant", "scope": {"value": "user", "label": "Usuário"}, "rich": true}),
    );
    Ok(())
}

#[laravel::test(app = create)]
async fn invalid_changes_return_field_errors_without_writing(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let id = admin.id.to_string();
    for (name, operation, value, field) in [
        ("unknown", "activate", "", "name"),
        ("accounts.registration", "deactivate", "", "user_id"),
        ("test.variant", "delete", "", "operation"),
        ("test.variant", "variant", "{", "value"),
        ("test.variant", "variant", "42", "value"),
    ] {
        app.post(FLAGS)
            .from(FLAGS)
            .acting_as(&admin)
            .form([
                ("name", name),
                ("operation", operation),
                ("value", value),
                ("user_id", &id),
            ])
            .await
            .assert_redirect_back_with_errors(&[field]);
    }
    app.assert_database_count("features", 1).await;
    app.assert_database_has("features", json!({ "name": "accounts.two_factor" }))
        .await;
    app.assert_database_count("flag_changes", 0).await;
    Ok(())
}

#[laravel::test(app = create)]
async fn a_stored_json_null_is_distinct_from_an_unassigned_flag(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    for value in ["null", "true"] {
        app.post(FLAGS)
            .acting_as(&admin)
            .form([("name", "test.json"), ("operation", "variant"), ("value", value)])
            .await
            .assert_redirect_to(FLAGS);
        app.get(FLAGS)
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_inertia()
            .contains(
                "flags",
                json!({
                    "name": "test.json",
                    "scope": {"value": "global", "label": "Global · Todos"},
                    "rich": true,
                    "value": serde_json::from_str::<serde_json::Value>(value)?,
                }),
            );
    }
    Ok(())
}

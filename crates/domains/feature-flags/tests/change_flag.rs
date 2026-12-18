use accounts::{User, flags};
use feature_flags::{ChangeFlag, actions::change_flag, queries::recent_changes};
use laravel::feature::{self, HasFeatures, ScopeKey, flag};
use laravel::testing::prelude::*;
use teams::Team;

#[flag(name = "test.color")]
fn color(_user: &User) -> Option<String> {
    Some("blue".into())
}

struct Unsupported;

impl HasFeatures for Unsupported {
    fn feature_key(&self) -> ScopeKey {
        ScopeKey::new("unsupported", 1)
    }
}

#[flag(name = "test.unsupported")]
fn unsupported(_scope: &Unsupported) -> bool {
    false
}

fn team_change(team_id: u64, operation: &str) -> ChangeFlag {
    ChangeFlag {
        team_id: Some(team_id),
        ..change("teams.member_directory", None, operation, None)
    }
}

#[laravel::test(app = database_app)]
async fn team_assignments_are_isolated_and_the_audit_keeps_the_team_id(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let team = Team::factory().create().await?;
    let other = Team::factory().create().await?;
    change_flag(&admin, team_change(team.id, "activate")).await?;
    app.assert_database_count("features", 1).await;
    assert!(team.features().active(teams::flags::member_directory).await?);
    assert!(!other.features().active(teams::flags::member_directory).await?);
    change_flag(&admin, team_change(team.id, "forget")).await?;
    app.assert_database_count("features", 1).await;
    assert!(!team.features().active(teams::flags::member_directory).await?);
    let changes = recent_changes().await?;
    assert_eq!(changes.len(), 2);
    assert_eq!(changes[0].operation, "forget");
    assert_eq!(changes[1].operation, "activate");
    for change in changes {
        assert_eq!(change.team_id, Some(team.id));
        assert_eq!(change.actor_id, admin.id);
        assert!(change.user_id.is_none());
    }
    Ok(())
}

fn database_app() -> Application {
    app::testing::configure()
        .with_envs([("FEATURE_STORE", "database")])
        .create()
}

fn change(name: &str, user_id: Option<u64>, operation: &str, value: Option<&str>) -> ChangeFlag {
    ChangeFlag {
        name: name.into(),
        user_id,
        team_id: None,
        operation: operation.into(),
        value: value.map(String::from),
    }
}

#[laravel::test(app = database_app)]
async fn admin_can_disable_enable_and_reset_registration(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    for (operation, expected) in [
        ("deactivate", false),
        ("activate", true),
        ("deactivate", false),
        ("forget", true),
    ] {
        change_flag(&admin, change("accounts.registration", None, operation, None)).await?;
        if operation == "forget" {
            app.assert_database_count("features", 0).await;
        }
        assert_eq!(feature::active(flags::registration).await?, expected);
    }
    let changes = recent_changes().await?;
    assert_eq!(changes.len(), 4);
    assert_eq!(changes[0].actor_id, admin.id);
    assert_eq!(changes[0].name, "accounts.registration");
    assert_eq!(changes[0].user_id, None);
    assert_eq!(changes[0].operation, "forget");
    Ok(())
}

#[laravel::test(app = database_app)]
async fn variants_only_affect_the_selected_user(_app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let target = Some(user.id);
    change_flag(&admin, change("test.color", target, "variant", Some(r#""red""#))).await?;
    assert_eq!(user.features().value(color).await?.as_deref(), Some("red"));
    assert_eq!(admin.features().value(color).await?.as_deref(), Some("blue"));
    change_flag(&admin, change("test.color", target, "deactivate", None)).await?;
    assert_eq!(user.features().value(color).await?, None);
    change_flag(&admin, change("test.color", target, "forget", None)).await?;
    assert_eq!(user.features().value(color).await?.as_deref(), Some("blue"));
    let changes = recent_changes().await?;
    assert_eq!(changes.len(), 3);
    assert_eq!(changes[2].actor_id, admin.id);
    assert_eq!(changes[2].user_id, target);
    assert_eq!(changes[2].operation, "variant");
    Ok(())
}

#[laravel::test(app = database_app)]
async fn denied_and_invalid_changes_leave_no_flag_or_audit_record(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let target = Some(user.id);
    assert!(
        change_flag(&user, change("accounts.registration", None, "deactivate", None))
            .await
            .is_err()
    );
    let team = Team::factory().for_(Team::owner, &user).create().await?;
    assert!(change_flag(&user, team_change(team.id, "activate")).await.is_err());
    for input in [
        change("test.unsupported", None, "activate", None),
        change("test.unsupported", target, "activate", None),
        change("teams.member_directory", None, "activate", None),
        change("teams.member_directory", target, "activate", None),
        team_change(u64::MAX, "activate"),
        team_change(team.id + 100, "activate"),
        ChangeFlag {
            user_id: target,
            ..team_change(team.id, "activate")
        },
        ChangeFlag {
            name: "accounts.registration".into(),
            ..team_change(team.id, "deactivate")
        },
        change("test.color", Some(u64::MAX), "forget", None),
        change("unknown", None, "activate", None),
        change("accounts.registration", target, "activate", None),
        change("accounts.registration", None, "variant", Some("true")),
        change("test.color", None, "forget", None),
        change("test.color", Some(user.id + 100), "forget", None),
        change("test.color", target, "activate", None),
        change("test.color", target, "purge", None),
        change("test.color", target, "forget", Some("false")),
        change("test.color", target, "variant", Some("{")),
        change("test.color", target, "variant", Some("42")),
        change("test.color", target, "variant", Some("false")),
    ] {
        assert!(change_flag(&admin, input).await.is_err());
    }
    app.assert_database_count("features", 0).await;
    assert!(recent_changes().await?.is_empty());
    Ok(())
}

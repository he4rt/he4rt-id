use accounts::{User, flags};
use feature_flags::{ChangeFlag, actions::change_flag, queries::recent_changes};
use laravel::feature::{self, HasFeatures, ScopeKey, flag};
use laravel::testing::prelude::*;

#[flag(name = "test.color")]
fn color(_user: &User) -> Option<String> {
    Some("blue".into())
}

struct Team;

impl HasFeatures for Team {
    fn feature_key(&self) -> ScopeKey {
        ScopeKey::new("Team", 1)
    }
}

#[flag(name = "test.team")]
fn team_flag(_team: &Team) -> bool {
    false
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
    for input in [
        change("test.team", None, "activate", None),
        change("test.team", target, "activate", None),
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

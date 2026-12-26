use laravel::testing::prelude::*;
use products::actions::{enroll, switch_role};
use products::{ACADEMY, Role};

/// `refresh_database` only runs in the testing environment, so the test migrates its own database.
fn production() -> Application {
    app::configure()
        .for_testing(concat!(env!("CARGO_MANIFEST_DIR"), "/../../.."))
        .with_envs([
            ("APP_ENV", "production"),
            ("DB_CONNECTION", "sqlite"),
            ("DATABASE_URL", "sqlite::memory:"),
        ])
        .create()
}

#[laravel::test(app = production)]
async fn members_never_promote_themselves_in_production(app: Application) -> laravel::Result<()> {
    app.command("migrate --force").await.assert_successful();
    let member = enroll(ACADEMY, "subject").await?;
    assert!(switch_role(&member).await.is_err());
    assert_eq!(enroll(ACADEMY, "subject").await?.role, Role::Student);
    Ok(())
}

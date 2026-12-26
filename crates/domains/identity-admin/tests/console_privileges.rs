use accounts::User;
use identity_admin::{IdentityAudit, actions::set_privileges};
use laravel::{db, testing::prelude::*};

fn identity() -> Application {
    app::testing::configure().with_env("HE4RT_ID", "true").create()
}

#[laravel::test(app = identity)]
async fn only_effective_changes_reach_the_audit(_app: Application) -> laravel::Result<()> {
    let account = User::factory().create().await?;
    assert!(!set_privileges("missing@example.test", true).await?);
    assert!(set_privileges(&account.email, true).await?);
    assert!(!set_privileges(&account.email, true).await?);
    assert!(set_privileges(&account.email, false).await?);
    assert!(!set_privileges(&account.email, false).await?);
    let records = IdentityAudit::query().order_by(IdentityAudit::id).get().await?;
    let operations: Vec<_> = records.iter().map(|entry| entry.operation.as_str()).collect();
    assert_eq!(operations, ["admin.granted", "admin.revoked"]);
    for entry in &records {
        assert_eq!(entry.actor_id, None);
        assert_eq!(entry.target, account.id.to_string());
    }
    Ok(())
}

#[laravel::test(app = identity)]
async fn the_privilege_rolls_back_when_its_audit_fails(_app: Application) -> laravel::Result<()> {
    let account = User::factory().create().await?;
    db::transaction(async |tx| tx.schema().rename("identity_audits", "unavailable_audits").await).await?;
    assert!(set_privileges(&account.email, true).await.is_err());
    let unchanged = User::find_or_fail(account.id).await?;
    assert!(!unchanged.is_admin);
    assert_eq!(unchanged.identity_version, account.identity_version);
    Ok(())
}

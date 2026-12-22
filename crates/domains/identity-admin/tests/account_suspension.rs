use accounts::User;
use identity_admin::{IdentityAudit, actions::set_account_suspension};
use laravel::testing::prelude::*;

#[laravel::test]
async fn each_transition_has_one_audit_without_credentials(app: Application) -> laravel::Result<()> {
    let actor = User::factory().admin().create().await?;
    let target = User::factory().create().await?;

    assert!(set_account_suspension(&actor, &target, true).await?);
    assert!(!set_account_suspension(&actor, &target, true).await?);
    assert!(set_account_suspension(&actor, &target, false).await?);

    let log = IdentityAudit::query().order_by(IdentityAudit::id.asc()).get().await?;
    assert_eq!(log.len(), 2);
    assert_eq!(log[0].operation, "account.suspended");
    assert_eq!(log[1].operation, "account.reactivated");
    for entry in log {
        assert_eq!(entry.actor_id, Some(actor.id));
        assert_eq!(entry.target, target.id.to_string());
    }
    let member = User::find_or_fail(target.id).await?;
    assert!(member.suspended_at.is_none());
    assert_eq!(member.identity_version, target.identity_version + 2);
    app.assert_database_count("identity_audits", 2).await;
    Ok(())
}

#[laravel::test]
async fn a_member_cannot_suspend_another_account_and_administrators_are_protected(
    app: Application,
) -> laravel::Result<()> {
    let actor = User::factory().create().await?;
    let target = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;

    assert_eq!(
        set_account_suspension(&actor, &target, true)
            .await
            .unwrap_err()
            .status(),
        403
    );
    assert_eq!(
        set_account_suspension(&admin, &admin, true).await.unwrap_err().status(),
        403
    );
    assert!(User::find_or_fail(target.id).await?.suspended_at.is_none());
    app.assert_database_count("identity_audits", 0).await;
    Ok(())
}

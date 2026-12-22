use accounts::{User, actions};
use laravel::db;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_an_active_admin_can_suspend_a_member(_app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let member = User::factory().create().await?;
    let other = User::factory().create().await?;
    let another_admin = User::factory().admin().create().await?;
    assert!(!actions::set_suspension(&other, &member, true).await?);
    assert!(!actions::set_suspension(&admin, &admin, true).await?);
    assert!(!actions::set_suspension(&admin, &another_admin, true).await?);
    assert!(actions::set_suspension(&admin, &member, true).await?);
    assert!(!actions::set_suspension(&admin, &member, true).await?);

    let suspended = User::find_or_fail(member.id).await?;
    assert!(suspended.suspended_at.is_some());
    assert_eq!(suspended.identity_version, 1);
    assert!(!actions::set_suspension(&other, &suspended, false).await?);

    assert!(actions::set_suspension(&admin, &suspended, false).await?);
    let restored = User::find_or_fail(member.id).await?;
    assert!(restored.suspended_at.is_none());
    assert_eq!(restored.identity_version, 2);
    assert_eq!(User::find_or_fail(other.id).await?.identity_version, 0);
    Ok(())
}

#[laravel::test]
async fn a_failed_admin_transaction_rolls_back_suspension_and_session_removal(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let member = User::factory().create().await?;
    db::table("sessions")
        .insert(db::values! {
            id: "test",
            user_id: member.id,
            payload: "test",
            last_activity: laravel::now(),
        })
        .await?;
    let result: laravel::Result<()> = db::transaction(async |_| {
        assert!(actions::set_suspension(&admin, &member, true).await?);
        app.assert_database_count("sessions", 0).await;
        Err(laravel::Error::msg("cancel"))
    })
    .await;
    assert!(result.is_err());
    app.assert_database_count("sessions", 1).await;
    let restored = User::find_or_fail(member.id).await?;
    assert!(restored.suspended_at.is_none());
    assert_eq!(restored.identity_version, 0);
    actions::revoke_sessions(&restored).await?;
    app.assert_database_count("sessions", 0).await;
    assert_eq!(User::find_or_fail(member.id).await?.identity_version, 1);
    Ok(())
}

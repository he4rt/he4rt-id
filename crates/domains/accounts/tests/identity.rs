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

fn identity() -> Application {
    app::testing::configure().with_envs([("HE4RT_ID", "true")]).create()
}

#[laravel::test]
async fn the_starter_has_no_identity_bootstrap(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    assert_eq!(actions::promote_local_admin(&user.email).await?, None);
    assert!(!User::find_or_fail(user.id).await?.is_admin);
    Ok(())
}

#[laravel::test(app = identity)]
async fn the_local_operator_can_promote_an_active_identity_once(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let suspended = User::factory().create().await?;
    assert_eq!(actions::promote_local_admin("missing@example.test").await?, None);
    assert_eq!(actions::promote_local_admin(&user.email).await?, Some(user.id));
    assert_eq!(actions::promote_local_admin(&user.email).await?, None);
    let admin = User::find_or_fail(user.id).await?;
    assert!(admin.is_admin);
    assert_eq!(admin.identity_version, 1);
    assert!(actions::set_suspension(&admin, &suspended, true).await?);
    assert_eq!(actions::promote_local_admin(&suspended.email).await?, None);
    assert_eq!(actions::demote_local_admin(&user.email).await?, Some(user.id));
    assert_eq!(actions::demote_local_admin(&user.email).await?, None);
    let demoted = User::find_or_fail(user.id).await?;
    assert!(!demoted.is_admin);
    assert_eq!(demoted.identity_version, 2);
    assert!(!actions::set_suspension(&admin, &suspended, false).await?);
    Ok(())
}

#[laravel::test(app = identity)]
async fn a_device_handle_only_revokes_an_active_session_of_its_owner(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    for (id, account) in [("here", &owner), ("there", &owner), ("different", &stranger)] {
        db::table("sessions")
            .insert(db::values! {
                id: id, user_id: account.id, payload: "sample", last_activity: laravel::now(),
            })
            .await?;
    }

    let devices = accounts::queries::devices(&owner, "here").await?;
    assert_eq!(devices.len(), 2);
    let current = devices.iter().find(|device| device.current).unwrap();
    assert!(!actions::revoke_device(&owner, "here", &current.handle).await?);
    let handle = &devices.iter().find(|device| !device.current).unwrap().handle;
    assert_eq!(handle.len(), 64);
    assert!(!actions::revoke_device(&stranger, "different", handle).await?);
    app.assert_database_count("identity_device_revocations", 0).await;
    let now = laravel::now().timestamp().as_second();
    db::table("identity_device_revocations")
        .insert(db::values! { account_id: owner.id, device: "expired", expires_at: now })
        .await?;
    assert!(actions::revoke_device(&owner, "here", handle).await?);
    assert!(!actions::revoke_device(&owner, "here", handle).await?);
    let revocations = db::table("identity_device_revocations")
        .select(["account_id", "device", "expires_at"])
        .get::<(u64, String, i64)>()
        .await?;
    assert_eq!(revocations, vec![(owner.id, handle.clone(), now + 3 * 60 * 60)]);
    assert_eq!(User::find_or_fail(owner.id).await?.identity_version, 0);
    app.assert_database_count("sessions", 2).await;
    app.travel(3.hours());
    assert!(accounts::queries::devices(&owner, "here").await?.is_empty());
    Ok(())
}

use accounts::User;
use identity::Client;
use identity_admin::{IdentityAudit, actions};
use laravel::{db, testing::prelude::*};

fn local() -> Application {
    app::testing::configure().with_env("HE4RT_ID", "true").create()
}

async fn pending_client() -> laravel::Result<Client> {
    identity::actions::import_client("demo", "tester", "Teste", "https://example.test/callback", "pending").await?;
    Client::query().first_or_fail().await
}

#[laravel::test(app = local)]
async fn unchanged_or_missing_targets_do_not_create_duplicate_records(app: Application) -> laravel::Result<()> {
    let account = User::factory().create().await?;
    let client = pending_client().await?;
    assert!(!actions::set_local_privileges("missing@example.test", true).await?);
    assert!(actions::set_local_privileges(&account.email, true).await?);
    assert!(!actions::set_local_privileges(&account.email, true).await?);
    assert!(actions::approve_locally(&client.client_id).await?);
    assert!(!actions::approve_locally(&client.client_id).await?);
    assert!(!actions::approve_locally("missing").await?);
    assert!(actions::set_local_privileges(&account.email, false).await?);
    assert!(!actions::set_local_privileges(&account.email, false).await?);
    app.assert_database_count("identity_audits", 3).await;
    let records = IdentityAudit::query().order_by(IdentityAudit::id).get().await?;
    assert!(records.iter().all(|r| r.actor_id.is_none()));
    assert_eq!(records[0].operation, "admin.granted");
    assert_eq!(records[0].target, account.id.to_string());
    assert_eq!(records[1].operation, "client.approved");
    assert_eq!(records[1].target, client.client_id);
    assert_eq!(records[2].operation, "admin.revoked");
    assert_eq!(records[2].target, account.id.to_string());
    Ok(())
}

#[laravel::test(app = local)]
async fn local_privilege_and_approval_writes_roll_back_if_audit_fails(_app: Application) -> laravel::Result<()> {
    let account = User::factory().create().await?;
    let client = pending_client().await?;
    db::transaction(async |tx| tx.schema().rename("identity_audits", "unavailable_audits").await).await?;
    assert!(actions::set_local_privileges(&account.email, true).await.is_err());
    assert!(actions::approve_locally(&client.client_id).await.is_err());
    let unchanged = User::find_or_fail(account.id).await?;
    assert!(!unchanged.is_admin);
    assert_eq!(unchanged.identity_version, account.identity_version);
    assert_eq!(Client::find_or_fail(client.id).await?.status, "pending");
    Ok(())
}

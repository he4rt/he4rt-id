mod common;

use accounts::{User, identity};
use identity_admin::IdentityAudit;
use laravel::model::create;
use laravel::testing::prelude::*;
use panel_admin::PanelAdminServiceProvider;
use serde_json::{Value, json};

const ADMIN: &str = "/admin/identity";

fn identity_app() -> Application {
    operator_app("true")
}

fn require_factor() -> Application {
    operator_app("false")
}

fn operator_app(password_only: &'static str) -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("HE4RT_ID_LOCAL_PASSWORD_ONLY", password_only),
            ("HE4RT_SOCKET", ""),
        ])
        .with_providers(|providers| {
            providers.add(PanelAdminServiceProvider);
        })
        .create()
}

fn session(actor: &User) -> Value {
    json!({
        (identity::VERSION): actor.identity_version,
        (identity::PASSWORD): [actor.id, laravel::now().timestamp().as_second()],
    })
}

#[laravel::test(app = common::create)]
async fn the_default_starter_does_not_expose_he4rt_to_its_administrators(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    app.get(ADMIN).acting_as(&admin).await.assert_not_found();
    app.post(format!("{ADMIN}/keys"))
        .acting_as(&admin)
        .await
        .assert_not_found();
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn guests_members_and_administrators_without_a_current_proof_cannot_operate(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    app.get(ADMIN).await.assert_unauthorized();
    app.get(ADMIN)
        .acting_as(&user)
        .with_session(session(&user))
        .await
        .assert_forbidden();
    app.get(ADMIN).acting_as(&admin).await.assert_redirect_to("/app");
    let mut stale = session(&admin);
    stale[identity::VERSION] = json!(admin.identity_version + 1);
    for url in [
        format!("{ADMIN}/accounts/{}/suspensions", user.id),
        format!("{ADMIN}/accounts/{}/reactivations", user.id),
        format!("{ADMIN}/clients/1/reviews"),
        format!("{ADMIN}/keys"),
    ] {
        app.post(&url).await.assert_unauthorized();
        app.post(&url)
            .acting_as(&user)
            .with_session(session(&user))
            .await
            .assert_forbidden();
        app.post(&url)
            .acting_as(&admin)
            .with_session(&stale)
            .await
            .assert_redirect_to("/app");
    }
    app.assert_database_count("identity_audits", 0).await;
    Ok(())
}

#[laravel::test(app = require_factor)]
async fn password_alone_is_not_a_proof_when_second_factor_is_enabled(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let mut verified = session(&admin);
    app.get(ADMIN)
        .acting_as(&admin)
        .with_session(&verified)
        .await
        .assert_redirect_to("/app");
    verified[accounts::flags::VERIFIED_USER] = json!(admin.id);
    verified[identity::PROOF] = json!([admin.id, laravel::now().timestamp().as_second()]);
    app.get(ADMIN)
        .acting_as(&admin)
        .with_session(&verified)
        .await
        .assert_ok();
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn search_filters_the_member_directory_without_leaking_private_attributes(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory()
        .state(|row, _| row.email("search-test@example.test"))
        .create()
        .await?;
    app.get(format!("{ADMIN}?q=SEARCH-TEST"))
        .acting_as(&admin)
        .with_session(session(&admin))
        .await
        .assert_ok()
        .assert_inertia()
        .component("operations/index")
        .equals("summary.accounts", 2)
        .equals("section.value", "accounts")
        .equals("section.data.total", 1)
        .equals("section.data.rows.0.id", user.id)
        .equals("section.data.rows.0.canSuspend", true)
        .missing("section.data.rows.0.password")
        .missing("section.data.rows.0.identity_version")
        .missing("section.data.rows.0.remember_token");
    app.get(format!("{ADMIN}?q={}", admin.id))
        .acting_as(&admin)
        .with_session(session(&admin))
        .await
        .assert_inertia()
        .equals("section.data.rows.0.canSuspend", false);
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn suspension_and_reactivation_are_confirmed_and_audited(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let suspend = format!("{ADMIN}/accounts/{}/suspensions", user.id);
    let reactivate = format!("{ADMIN}/accounts/{}/reactivations", user.id);
    let confirmed = [("confirmed", "1")];
    let proof = session(&admin);
    for action in ["suspensions", "reactivations"] {
        app.post(format!("{ADMIN}/accounts/{}/{action}", admin.id))
            .acting_as(&admin)
            .with_session(&proof)
            .form(confirmed)
            .await
            .assert_forbidden();
        app.post(format!("{ADMIN}/accounts/{}/{action}", user.id))
            .acting_as(&admin)
            .with_session(&proof)
            .form([("confirmed", "0")])
            .await
            .assert_invalid(&["confirmed"]);
    }
    app.assert_database_count("identity_audits", 0).await;
    app.post(&suspend)
        .acting_as(&admin)
        .with_session(&proof)
        .json(json!({"confirmed": 1}))
        .await
        .assert_redirect();
    assert!(User::find_or_fail(user.id).await?.suspended_at.is_some());
    app.post(&suspend)
        .acting_as(&admin)
        .with_session(&proof)
        .form(confirmed)
        .await
        .assert_invalid(&["confirmed"]);
    app.post(&reactivate)
        .acting_as(&admin)
        .with_session(&proof)
        .form(confirmed)
        .await
        .assert_redirect();
    assert!(User::find_or_fail(user.id).await?.suspended_at.is_none());
    app.get(format!("{ADMIN}?section=audit"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 2)
        .equals("section.data.rows.0.operation.value", "account.reactivated")
        .equals("section.data.rows.1.operation.value", "account.suspended")
        .equals("section.data.rows.0.actor", admin.id)
        .equals("section.data.rows.0.target", user.id.to_string());
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn offline_signer_and_unconfirmed_operations_never_advertise_a_rotation(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    app.get(format!("{ADMIN}?section=keys"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.value", "keys")
        .equals("section.data", Value::Null);
    let url = format!("{ADMIN}/keys");
    app.post(&url)
        .acting_as(&admin)
        .with_session(&proof)
        .form([("kid", "unknown")])
        .await
        .assert_invalid(&["confirmed"]);
    app.post(&url)
        .acting_as(&admin)
        .with_session(&proof)
        .form([("confirmed", "1"), ("kid", "unknown")])
        .await
        .assert_invalid(&["kid"]);
    assert_eq!(IdentityAudit::query().count().await?, 0);
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn only_pending_clients_can_be_reviewed_and_the_decision_is_durable_if_the_issuer_is_down(
    app: Application,
) -> laravel::Result<()> {
    use ::identity::Client;

    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    for decision in ["approve", "reject"] {
        let callback = format!("https://example.test/{decision}");
        let client = create!(Client {
            client_id: decision,
            owner: "test-owner",
            project: decision,
            name: "Projeto",
            callback: &callback,
            status: "pending",
            environment: "sandbox",
        })
        .await?;
        let path = format!("{ADMIN}/clients/{}/reviews", client.id);
        app.get(format!("{ADMIN}?section=clients&q=pending"))
            .acting_as(&admin)
            .with_session(&proof)
            .await
            .assert_inertia()
            .equals("section.data.total", 1)
            .equals("section.data.rows.0.id", client.id)
            .equals("section.data.rows.0.callback", &callback)
            .missing("section.data.rows.0.secret");
        app.post(&path)
            .acting_as(&admin)
            .with_session(&proof)
            .form([("confirmed", "1"), ("decision", "other")])
            .await
            .assert_invalid(&["decision"]);
        app.post(&path)
            .acting_as(&admin)
            .with_session(&proof)
            .form([("decision", decision)])
            .await
            .assert_invalid(&["confirmed"]);
        app.post(&path)
            .acting_as(&admin)
            .with_session(&proof)
            .form([("confirmed", "1"), ("decision", decision)])
            .await
            .assert_redirect();
        let updated = Client::find_or_fail(client.id).await?;
        assert_eq!(
            updated.status,
            if decision == "approve" { "active" } else { "rejected" }
        );
        assert_eq!(updated.cleanup, decision == "reject");
        app.post(&path)
            .acting_as(&admin)
            .with_session(&proof)
            .form([("confirmed", "1"), ("decision", decision)])
            .await
            .assert_invalid(&["decision"]);
        if decision == "approve" {
            app.post(&path)
                .acting_as(&admin)
                .with_session(&proof)
                .form([("confirmed", "1"), ("decision", "disable")])
                .await
                .assert_redirect();
            let disabled = Client::find_or_fail(client.id).await?;
            assert_eq!(disabled.status, "disabled");
            assert!(disabled.cleanup);
        }
    }
    let changes = IdentityAudit::query().order_by(IdentityAudit::id.asc()).get().await?;
    assert_eq!(changes.len(), 3);
    assert_eq!(changes[0].operation, "client.approved");
    assert_eq!(changes[1].operation, "client.disabled");
    assert_eq!(changes[2].operation, "client.rejected");
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn monitoring_is_paginated_and_searchable_by_account(app: Application) -> laravel::Result<()> {
    use ::identity::Activity;

    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    let user = User::factory().create().await?;
    for _ in 0..21 {
        create!(Activity {
            account: user.id,
            client_id: "academy",
            action: "Login realizado",
            occurred_at: laravel::now().timestamp().as_second(),
        })
        .await?;
    }
    app.get(format!("{ADMIN}?section=activity&q={}&page=2", user.id))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 21)
        .equals("section.data.page", 2)
        .equals("section.data.rows.0.account", user.id)
        .equals("section.data.rows.0.clientId", "academy")
        .missing("section.data.rows.1")
        .missing("section.data.rows.0.email");
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn the_local_console_is_not_the_account_receiving_the_privilege(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    app.command(&format!("identity:admin {}", user.email))
        .await
        .assert_successful();
    app.command(&format!("identity:admin --remove {}", user.email))
        .await
        .assert_successful();
    app.get(format!("{ADMIN}?section=audit&q={}", user.id))
        .acting_as(&admin)
        .with_session(session(&admin))
        .await
        .assert_inertia()
        .equals("section.data.total", 2)
        .equals("section.data.rows.0.actor", Value::Null)
        .equals("section.data.rows.0.operation.value", "admin.revoked")
        .equals("section.data.rows.0.target", user.id.to_string())
        .equals("section.data.rows.1.actor", Value::Null)
        .equals("section.data.rows.1.operation.value", "admin.granted")
        .equals("section.data.rows.1.target", user.id.to_string());
    Ok(())
}

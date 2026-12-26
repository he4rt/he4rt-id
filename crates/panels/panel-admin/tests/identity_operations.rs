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
        .with_envs([("HE4RT_ID", "true"), ("HE4RT_ID_LOCAL_PASSWORD_ONLY", password_only)])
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
async fn the_signing_key_rotates_only_when_the_operator_saw_the_active_one(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    let keys = format!("{ADMIN}?section=keys");
    let current = async || -> laravel::Result<(Value, Value)> {
        let page = app.get(&keys).acting_as(&admin).with_session(&proof).await;
        let page = page.assert_inertia();
        page.equals("section.value", "keys");
        Ok((
            page.prop("section.data.kid").unwrap().clone(),
            page.prop("section.data.keys").unwrap().clone(),
        ))
    };
    let (kid, published) = current().await?;
    assert_eq!(published, 1);
    let url = format!("{ADMIN}/keys");
    let rotate = async |fields: Value| app.post(&url).acting_as(&admin).with_session(&proof).form(fields).await;
    rotate(json!({"kid": kid})).await.assert_invalid(&["confirmed"]);
    rotate(json!({"confirmed": "1", "kid": "unknown"}))
        .await
        .assert_invalid(&["kid"]);
    assert_eq!(IdentityAudit::query().count().await?, 0);
    rotate(json!({"confirmed": "1", "kid": kid})).await.assert_redirect();
    let (next, published) = current().await?;
    assert_ne!(next, kid);
    assert_eq!(published, 2);
    // A second tab still shows the previous key.
    rotate(json!({"confirmed": "1", "kid": kid}))
        .await
        .assert_invalid(&["kid"]);
    let audits = IdentityAudit::query().get().await?;
    assert_eq!(audits.len(), 1);
    assert_eq!(audits[0].operation, "key.rotated");
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn only_pending_clients_can_be_reviewed_and_each_decision_is_audited(app: Application) -> laravel::Result<()> {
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
    for offset in 0..21 {
        create!(Activity {
            account: user.id,
            client_id: "clube",
            action: format!("Login {offset}"),
            occurred_at: laravel::now().timestamp().as_second() - offset * 60,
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
        .equals("section.data.rows.0.clientId", "clube")
        .equals("section.data.rows.0.action", "Login 20")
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

#[laravel::test(app = identity_app)]
async fn directory_filters_apply_before_pagination_and_preserve_search_on_review(
    app: Application,
) -> laravel::Result<()> {
    use ::identity::Client;

    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    for id in 1..=11 {
        let status = if id == 11 { "active" } else { "pending" };
        let name = if id == 10 { "Outro" } else { "Clube" };
        let key = format!("app{id}");
        create!(Client {
            client_id: &key,
            owner: "publisher",
            name,
            project: &key,
            callback: format!("https://exemplo.test/{id}"),
            environment: "sandbox",
            status
        })
        .await?;
    }

    let filter = "section=clients&state=pending&q=Clube";
    app.get(format!("{ADMIN}?{filter}&page=2"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.state", "pending")
        .equals("section.data.page", 2)
        .equals("section.data.total", 9)
        .equals("section.data.rows.0.clientId", "app1");
    let client = Client::query()
        .filter(Client::client_id.eq("app1"))
        .first_or_fail()
        .await?;
    let response = app
        .post(format!("{ADMIN}/clients/{}/reviews?{filter}", client.id))
        .acting_as(&admin)
        .with_session(&proof)
        .form([("confirmed", "1"), ("decision", "approve")])
        .await;
    response.assert_redirect();
    app.get(format!("{ADMIN}?{filter}"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 8)
        .equals("section.data.search", "Clube");
    app.get(format!("{ADMIN}?section=clients&state=active&q=Clube"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 2);
    app.get(format!("{ADMIN}?section=accounts&state=suspended"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 0)
        .equals("section.data.state", "suspended");
    app.get(format!("{ADMIN}?section=accounts&state=pending"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 1)
        .equals("section.data.state", "all");
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn published_apps_match_the_account_even_with_duplicate_names_and_missing_links(
    app: Application,
) -> laravel::Result<()> {
    use ::identity::{Client, issuer::ensure_subject};

    let admin = User::factory().admin().create().await?;
    let proof = session(&admin);
    let member = User::factory().state(|row, _| row.name("Nina")).create().await?;
    let other = User::factory().state(|row, _| row.name("Nina")).create().await?;
    let owner = ensure_subject(member.id).await?;
    let other_owner = ensure_subject(other.id).await?;
    for number in 1..=22 {
        let publisher = match number {
            22 => "missing",
            21 => &other_owner,
            _ => &owner,
        };
        create!(Client {
            client_id: format!("app{number}"),
            owner: publisher,
            name: "Clube",
            project: format!("clube-{number}"),
            callback: format!("https://exemplo.test/{number}"),
            environment: "production",
            status: "pending"
        })
        .await?;
    }

    let filter = format!("{ADMIN}?section=clients&publisher={}", member.id);
    app.get(&filter)
        .acting_as(&other)
        .with_session(session(&other))
        .await
        .assert_forbidden();
    app.get(format!("{filter}&state=pending&page=3"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 20)
        .equals("section.data.filters.publisher", member.id.to_string())
        .equals("section.data.rows.0.publisher.id", member.id)
        .equals("section.data.rows.0.publisher.name", "Nina")
        .equals("section.data.rows.3.clientId", "app1")
        .missing("section.data.rows.4")
        .missing("section.data.rows.0.publisher.email");
    for publisher in [admin.id.to_string(), "invalid".to_owned()] {
        app.get(format!("{ADMIN}?section=clients&publisher={publisher}"))
            .acting_as(&admin)
            .with_session(&proof)
            .await
            .assert_inertia()
            .equals("section.data.total", 0);
    }
    app.get(format!("{ADMIN}?section=clients&client=app22"))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 1)
        .equals("section.data.rows.0.publisher", Value::Null);
    app.get(format!("{ADMIN}?q=%23{}", member.id))
        .acting_as(&admin)
        .with_session(&proof)
        .await
        .assert_inertia()
        .equals("section.data.total", 1)
        .equals("section.data.rows.0.id", member.id);
    assert_eq!(::identity::queries::subject(admin.id).await?, None);
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn audit_filters_separate_actors_and_targets_and_match_operation_labels(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let other = User::factory().admin().create().await?;
    let proof = session(&admin);
    for (actor, operation, target) in [
        (admin.id, "account.suspended", other.id.to_string()),
        (other.id, "admin.granted", admin.id.to_string()),
        (admin.id, "legacy.deleted", "archived".to_owned()),
    ] {
        create!(IdentityAudit {
            actor_id: actor,
            operation,
            target
        })
        .await?;
    }
    for _ in 0..21 {
        create!(IdentityAudit {
            actor_id: admin.id,
            operation: "client.approved",
            target: "clube"
        })
        .await?;
    }
    let audit = async |filter: String| {
        app.get(format!("{ADMIN}?section=audit&{filter}"))
            .acting_as(&admin)
            .with_session(&proof)
            .await
    };
    for term in ["Aplica%C3%A7%C3%A3o+aprovada", "client.approved"] {
        audit(format!("operation=all&q={term}&page=2"))
            .await
            .assert_inertia()
            .equals("section.data.total", 21)
            .equals("section.data.rows.0.operation.label", "Aplicação aprovada")
            .missing("section.data.rows.1");
    }
    audit(format!("actor=%23{}", admin.id))
        .await
        .assert_inertia()
        .equals("section.data.total", 23);
    audit(format!("target=%23{}", admin.id))
        .await
        .assert_inertia()
        .equals("section.data.total", 1)
        .equals("section.data.rows.0.actor", other.id);
    audit("q=Outra+opera%C3%A7%C3%A3o".to_owned())
        .await
        .assert_inertia()
        .equals("section.data.rows.0.operation.label", "Outra operação")
        .equals("section.data.rows.0.operation.value", "legacy.deleted");
    Ok(())
}

#[laravel::test(app = identity_app)]
async fn audit_dates_include_both_days_in_brasilia_time(app: Application) -> laravel::Result<()> {
    use laravel::time::Timestamp;
    let admin = User::factory().admin().create().await?;
    for (time, target, operation) in [
        ("2026-09-01T02:59:59Z", "app", "client.approved"),
        ("2026-09-01T03:00:00Z", "app", "client.approved"),
        ("2026-09-01T08:00:00Z", "other", "client.approved"),
        ("2026-09-02T02:59:59Z", "app", "client.approved"),
        ("2026-09-02T03:00:00Z", "app", "client.disabled"),
        ("2026-09-03T02:59:59Z", "app", "client.approved"),
        ("2026-09-03T03:00:00Z", "app", "client.approved"),
    ] {
        create!(IdentityAudit {
            actor_id: admin.id,
            operation,
            target,
            created_at: time.parse::<Timestamp>()?
        })
        .await?;
    }
    let filter = format!(
        "operation=client.approved&actor={}&target=app&from=2026-09-01",
        admin.id
    );
    for (day, expected) in [(1, 2), (2, 3)] {
        app.get(format!("{ADMIN}?section=audit&{filter}&to=2026-09-0{day}"))
            .acting_as(&admin)
            .with_session(session(&admin))
            .await
            .assert_inertia()
            .equals("section.data.filters.from", "2026-09-01")
            .equals("section.data.filters.operation", "client.approved")
            .equals("section.data.total", expected);
    }
    Ok(())
}

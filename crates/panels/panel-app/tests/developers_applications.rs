mod common;

use ::identity::{NewClient, actions};
use accounts::{User, identity};
use laravel::testing::prelude::*;
use panel_app::PanelAppServiceProvider;
use serde_json::json;

const DIRECTORY: &str = "/app/developers";

fn local() -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("HE4RT_ID_LOCAL_PASSWORD_ONLY", "true"),
            ("APP_URL", "https://id.he4rt.test"),
        ])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

#[laravel::test(app=common::create)]
async fn the_starter_does_not_publish_the_console(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.get(DIRECTORY).acting_as(&user).await.assert_not_found();
    app.post(DIRECTORY).acting_as(&user).await.assert_not_found();
    Ok(())
}

#[laravel::test(app=local)]
async fn directory_requires_a_current_identity_session(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.get(DIRECTORY).await.assert_redirect_to("/login");
    app.post(DIRECTORY).await.assert_redirect_to("/login");
    app.get(DIRECTORY).acting_as(&user).await.assert_redirect_to("/login");
    app.post(DIRECTORY)
        .acting_as(&user)
        .with_session(json!({
            (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
            (identity::VERSION): user.identity_version+1
        }))
        .await
        .assert_redirect_to("/login");
    app.assert_database_count("identity_clients", 0).await;
    Ok(())
}

#[laravel::test(app=local)]
async fn invalid_clients_are_never_registered(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let session = json!({
        (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
        (identity::VERSION): user.identity_version
    });
    for (field, value) in [
        ("callback", "https://test.example/retorno?x=1"),
        ("callback", "https://id.he4rt.test/callback"),
        ("callback", "http://terceiro.example/callback"),
        ("callback", "https://terceiro.example"),
        ("environment", "preview"),
        ("name", "!"),
        ("project", "!"),
        ("repository_url", "https://token@github.com/org/repo"),
        ("landing_url", "javascript:alert(1)"),
        ("landing_url", "http://clube.example"),
    ] {
        let mut data =
            json!({"name":"Aplicativo","environment":"sandbox","callback":"https://terceiro.localhost/callback"});
        data[field] = json!(value);
        app.post(DIRECTORY)
            .acting_as(&user)
            .with_session(session.clone())
            .json(data)
            .await
            .assert_invalid(&[field]);
    }
    app.assert_database_count("identity_clients", 0).await;
    Ok(())
}

#[laravel::test(app = local)]
async fn a_duplicate_project_points_to_the_field_that_named_it(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let register = async |name: &str, project: Option<&str>, environment: &str| {
        app.post(DIRECTORY)
            .acting_as(&user)
            .with_session(json!({
                (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
                (identity::VERSION): user.identity_version
            }))
            .json(json!({
                "name": name, "project": project, "environment": environment, "callback": "https://clube.example/retorno"
            }))
            .await
    };

    register("Clube", None, "sandbox").await.assert_redirect();
    register("Clube", None, "sandbox")
        .await
        .assert_invalid_messages(&[("name", "nome já identifica um projeto")])
        .assert_valid(&["project"]);
    for name in ["Clube", "Clube de sábado"] {
        register(name, Some("Clube"), "sandbox")
            .await
            .assert_invalid_messages(&[("project", "neste ambiente")])
            .assert_valid(&["name"]);
    }
    register("Clube de sábado", Some("Leitura"), "sandbox")
        .await
        .assert_redirect();
    register("Clube", None, "production").await.assert_redirect();
    app.assert_database_count("identity_clients", 3).await;
    Ok(())
}

#[laravel::test(app = local)]
async fn disabled_apps_still_count_toward_the_registration_limit(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    let register = async |number: u64| {
        app.post(DIRECTORY)
            .with_cookies_from(&login)
            .json(json!({"name":format!("Clube {number}"), "environment":"sandbox", "callback":"https://clube.example/retorno"}))
            .await
    };
    for number in 1..=19 {
        register(number).await.assert_redirect();
    }
    let client = ::identity::Client::query().first_or_fail().await?;
    assert!(actions::disable_client(&user, &client).await?);
    app.get(format!("{DIRECTORY}/create"))
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("count", 19)
        .equals("limit", 20);
    register(20).await.assert_redirect();
    app.get(DIRECTORY)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .has_count("applications", 20)
        .equals("limit", 20);
    app.get(format!("{DIRECTORY}/create?draft=invalid"))
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("count", 20)
        .equals("limit", 20);
    register(21)
        .await
        .assert_invalid_messages(&[("name", "não libera uma vaga")]);
    app.assert_database_count("identity_clients", 20).await;
    Ok(())
}

#[laravel::test(app = local)]
async fn only_production_reserves_a_callback(app: Application) -> laravel::Result<()> {
    let register = async |callback: &str, environment: &str| {
        let user = User::factory().create().await?;
        let response = app
            .post(DIRECTORY)
            .acting_as(&user)
            .with_session(json!({
                (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
                (identity::VERSION): user.identity_version
            }))
            .json(json!({"name":"Clube","environment":environment,"callback":callback}))
            .await;
        Ok::<_, laravel::Error>(response)
    };
    for _ in 0..2 {
        register("http://localhost:3000/retorno", "sandbox")
            .await?
            .assert_redirect();
    }
    register("http://localhost:3000/retorno", "production")
        .await?
        .assert_invalid(&["callback"]);
    register("https://clube.example/retorno", "sandbox")
        .await?
        .assert_redirect();
    register("https://clube.example/retorno", "production")
        .await?
        .assert_redirect();
    register("https://clube.example/retorno", "production")
        .await?
        .assert_invalid(&["callback"]);
    app.assert_database_count("identity_clients", 4).await;
    let statuses = ::identity::Client::query()
        .order_by(::identity::Client::id)
        .pluck(::identity::Client::status)
        .await?;
    assert_eq!(statuses, ["active", "active", "active", "pending"]);
    Ok(())
}

#[laravel::test(app = local)]
async fn a_new_application_opens_with_its_secret_only_once(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    app.get(DIRECTORY)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .component("applications/index")
        .has_count("applications", 0);
    app.get(format!("{DIRECTORY}/create"))
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .component("applications/create")
        .equals("count", 0)
        .equals("issuer", "https://id.he4rt.test")
        .equals("draft", serde_json::Value::Null)
        .equals("draftUnavailable", false);
    app.get(format!("{DIRECTORY}/create?draft=invalid"))
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("draft", serde_json::Value::Null)
        .equals("draftUnavailable", true);
    let created = app
        .post(DIRECTORY)
        .with_cookies_from(&login)
        .json(json!({"name":"Clube","environment":"sandbox","callback":"https://clube.localhost/callback"}))
        .await;
    let client = ::identity::Client::query().first_or_fail().await?;
    let path = format!("{DIRECTORY}/{}", client.id);
    created.assert_redirect_to(&path);

    let first = app.get(&path).with_cookies_from(&login).await;
    first.assert_ok().assert_see_html("\"secret\":");
    first
        .assert_inertia()
        .component("applications/show")
        .equals("application.clientId", &client.client_id)
        .equals("application.status", "active")
        .equals("application.statusLabel", "Ativa")
        .missing("application.secretHash")
        .has_count("activity", 0);
    app.get(&path)
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_dont_see_html("\"secret\":");
    app.get(DIRECTORY)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .has_count("applications", 1)
        .equals("applications.0.id", client.id);
    Ok(())
}

#[laravel::test(app = local)]
async fn an_application_shows_only_its_own_activity_and_only_to_its_owner(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let register = async |name: &str| {
        actions::register_client(
            &owner,
            NewClient {
                profile: Default::default(),
                project: Some(name.into()),
                name: name.into(),
                environment: "sandbox".into(),
                callback: format!("https://{name}.localhost/callback"),
            },
        )
        .await
    };
    let (club, _) = register("clube").await?;
    let (forum, _) = register("forum").await?;
    actions::record_activity(owner.id, &club.client_id, "Acesso permitido").await?;
    actions::record_activity(owner.id, &forum.client_id, "Acesso recusado").await?;
    let path = format!("{DIRECTORY}/{}", club.id);
    let session = |user: &User| {
        json!({
            (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
            (identity::VERSION): user.identity_version
        })
    };

    app.get(&path).await.assert_redirect_to("/login");
    app.get(&path)
        .acting_as(&stranger)
        .with_session(session(&stranger))
        .await
        .assert_forbidden();
    app.get(format!("{DIRECTORY}/999"))
        .acting_as(&owner)
        .with_session(session(&owner))
        .await
        .assert_not_found();
    app.get(&path)
        .acting_as(&owner)
        .with_session(session(&owner))
        .await
        .assert_inertia()
        .equals("application.name", "clube")
        .has_count("activity", 1)
        .equals("activity.0.action", "Acesso permitido")
        .missing("activity.0.account");
    Ok(())
}

#[laravel::test(app = local)]
async fn changing_client_credentials_needs_recent_password_confirmation(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    app.post(DIRECTORY)
        .with_cookies_from(&login)
        .json(json!({"name":"Clube","environment":"sandbox","callback":"https://clube.localhost/callback"}))
        .await
        .assert_redirect();
    let client = ::identity::Client::query().first_or_fail().await?;
    let path = format!("{DIRECTORY}/{}", client.id);
    let secret = format!("{path}/secrets");
    let confirm = "/app/confirm-password";
    app.post(&secret)
        .with_cookies_from(&login)
        .header("referer", format!("https://id.he4rt.test{path}"))
        .form([("confirmed", "1")])
        .await
        .assert_redirect_to(confirm);
    app.delete(&path)
        .with_cookies_from(&login)
        .json(json!({"confirmed":true}))
        .await
        .assert_status(423);
    app.get(confirm)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .component("auth/confirm-password");
    app.post(confirm)
        .with_cookies_from(&login)
        .form([("password", "wrong")])
        .await
        .assert_invalid_messages(&[("password", "Senha incorreta")]);
    let confirmed = app
        .post(confirm)
        .with_cookies_from(&login)
        .form([("password", "password")])
        .await;
    confirmed.assert_redirect_to(&path);
    app.post(&secret)
        .with_cookies_from(&confirmed)
        .json(json!({"confirmed":true}))
        .await
        .assert_redirect_to(&path);
    app.travel(11.minutes());
    app.post(&secret)
        .with_cookies_from(&confirmed)
        .json(json!({"confirmed":true}))
        .await
        .assert_status(423);
    Ok(())
}

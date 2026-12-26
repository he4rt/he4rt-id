mod common;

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
        ("environment", "preview"),
        ("name", "!"),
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
        .assert_redirect_to(DIRECTORY);
    let client = ::identity::Client::query().first_or_fail().await?;
    let path = format!("{DIRECTORY}/{}", client.id);
    let secret = format!("{path}/secrets");
    let confirm = "/app/confirm-password";
    app.post(&secret)
        .with_cookies_from(&login)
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
    confirmed.assert_redirect_to(DIRECTORY);
    app.post(&secret)
        .with_cookies_from(&confirmed)
        .json(json!({"confirmed":true}))
        .await
        .assert_redirect_to(DIRECTORY);
    app.travel(11.minutes());
    app.post(&secret)
        .with_cookies_from(&confirmed)
        .json(json!({"confirmed":true}))
        .await
        .assert_status(423);
    Ok(())
}

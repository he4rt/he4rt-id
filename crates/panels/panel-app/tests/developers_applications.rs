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
            ("HE4RT_SOCKET", ""),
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
    app.get(DIRECTORY)
        .acting_as(&user)
        .await
        .assert_redirect_to("/app/two-factor");
    app.post(DIRECTORY)
        .acting_as(&user)
        .with_session(json!({
            (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
            (identity::VERSION): user.identity_version+1
        }))
        .await
        .assert_redirect_to("/app/two-factor");
    app.assert_database_count("identity_clients", 0).await;
    Ok(())
}

#[laravel::test(app=local)]
async fn invalid_clients_are_rejected_before_contacting_the_issuer(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let session = json!({
        (identity::PASSWORD): [user.id, laravel::now().timestamp().as_second()],
        (identity::VERSION): user.identity_version
    });
    for (field, value) in [
        ("callback", "https://test.example/retorno?x=1"),
        ("callback", "https://id.he4rt.localhost:19443/callback"),
        ("environment", "preview"),
        ("name", "!"),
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

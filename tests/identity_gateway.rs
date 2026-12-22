use laravel::testing::prelude::*;
use serde_json::json;

const TOKEN: &str = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const ROOT: &str = "/internal/identity";
fn gateway() -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("HE4RT_GATEWAY_TOKEN", TOKEN),
            ("HE4RT_SOCKET", ""),
        ])
        .create()
}

#[laravel::test(app=gateway)]
async fn only_the_private_adapter_can_sync_registry(app: Application) -> laravel::Result<()> {
    let url = format!("{ROOT}/clients");
    let data = json!({"id":"app123","owner":"owner","name":"Teste","callback":"https://clube.localhost:19990/retorno","status":"pending"});
    app.post(&url).json(data.clone()).await.assert_status(404);
    app.post(&url)
        .token("wrong")
        .json(data.clone())
        .await
        .assert_status(404);
    app.post(&url).token(TOKEN).json(data.clone()).await.assert_ok();
    let client = json!({"client_id":"app123"});
    app.post(format!("{ROOT}/lookup"))
        .token(TOKEN)
        .json(client.clone())
        .await
        .assert_json_path("app", None::<String>);
    app.post(format!("{ROOT}/approval"))
        .token(TOKEN)
        .json(client.clone())
        .await
        .assert_json_path("approved", true);
    app.post(&url).token(TOKEN).json(data).await.assert_ok();
    app.post(format!("{ROOT}/approval"))
        .token(TOKEN)
        .json(client.clone())
        .await
        .assert_json_path("approved", false);
    app.post(format!("{ROOT}/lookup"))
        .token(TOKEN)
        .json(client)
        .await
        .assert_json_path("app.id", "app123")
        .assert_json_missing_path("app.owner");
    app.assert_database_count("identity_clients", 1).await;
    app.assert_database_count("identity_audits", 1).await;
    Ok(())
}

#[laravel::test(app=gateway)]
async fn interrupted_changes_block_authorization_even_while_issuer_offline(app: Application) -> laravel::Result<()> {
    let data = json!({"id":"app987","owner":"owner","name":"Clube","callback":"https://clube.test/retorno","status":"disabling"});
    app.post(format!("{ROOT}/clients"))
        .token(TOKEN)
        .json(data)
        .await
        .assert_ok();
    assert!(identity::actions::flush_revocations().await.is_err());
    let client = identity::Client::query().first_or_fail().await?;
    assert!(client.cleanup);
    assert!(identity::queries::active(&client.client_id).await?.is_none());
    Ok(())
}

#[laravel::test(app=gateway)]
async fn local_rotation_is_private_and_requires_a_live_signer(app: Application) -> laravel::Result<()> {
    let url = format!("{ROOT}/rotation");
    app.post(&url).await.assert_status(404);
    app.post(&url).token("wrong").await.assert_status(404);
    app.post(&url).token(TOKEN).await.assert_status(503);
    Ok(())
}

#[laravel::test(app=gateway)]
async fn backend_calls_reject_anonymous_browsers_and_do_not_create_sessions(app: Application) -> laravel::Result<()> {
    for path in ["/token", "/session/check"] {
        app.post(path)
            .await
            .assert_unauthorized()
            .assert_json_path("error", "invalid_client");
    }
    for path in ["/session/check", "/token"] {
        app.post(path)
            .header("authorization", "Basic YWNhZGVteTpzZWNyZXQ=")
            .header("origin", "https://example.test")
            .form([("sub", "invalid")])
            .await
            .assert_status(if path == "/session/check" { 401 } else { 503 });
    }
    app.get("/userinfo")
        .await
        .assert_unauthorized()
        .assert_json_path("error", "invalid_token");
    app.post("/userinfo").token("synthetic").await.assert_status(503);
    Ok(())
}

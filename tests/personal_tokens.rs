use accounts::{User, actions, identity::ACCOUNT_READ};
use laravel::auth::PersonalAccessToken;
use laravel::testing::prelude::*;

fn identity() -> Application {
    app::testing::configure().with_envs([("HE4RT_ID", "true")]).create()
}

#[laravel::test]
async fn the_starter_does_not_publish_the_account_api(app: Application) {
    app.get("/api/me").await.assert_not_found();
}

#[laravel::test(app = identity)]
async fn only_a_live_read_token_can_fetch_the_minimal_account(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    app.get("/api/me").await.assert_unauthorized();
    let other = PersonalAccessToken::create(&user, "Outro").scopes(["other"]).await?;
    app.get("/api/me")
        .header("Authorization", format!("Bearer {}", other.plain_text()))
        .await
        .assert_forbidden();
    let token = PersonalAccessToken::create(&user, "CLI")
        .scopes([ACCOUNT_READ])
        .expires_in(30.days())
        .await?;
    let bearer = format!("Bearer {}", token.plain_text());
    app.get("/api/me")
        .header("Authorization", &bearer)
        .await
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_exact_json(json!({"id":user.id,"name":user.name}));
    app.get("/userinfo")
        .header("Authorization", &bearer)
        .await
        .assert_unauthorized();
    app.travel(31.days());
    app.get("/api/me")
        .header("Authorization", bearer)
        .await
        .assert_unauthorized();
    Ok(())
}

#[laravel::test(app = identity)]
async fn reinstating_an_account_does_not_restore_tokens(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let token = PersonalAccessToken::create(&user, "CLI").scopes([ACCOUNT_READ]).await?;
    actions::set_suspension(&admin, &user, true).await?;
    app.assert_database_count("personal_access_tokens", 0).await;
    actions::set_suspension(&admin, &user, false).await?;
    app.get("/api/me")
        .header("Authorization", format!("Bearer {}", token.plain_text()))
        .await
        .assert_unauthorized();
    Ok(())
}

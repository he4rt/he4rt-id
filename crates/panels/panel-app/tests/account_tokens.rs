#[path = "common/identity.rs"]
mod common;

use accounts::User;
use laravel::auth::PersonalAccessToken;
use laravel::testing::prelude::*;

const TOKENS: &str = "/app/account/tokens";

#[laravel::test(app = common::create)]
async fn personal_tokens_require_confirmation_and_are_shown_once(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    app.get(TOKENS).await.assert_redirect_to("/login");
    let login = common::sign_in(&app, &owner).await;
    app.post(TOKENS)
        .with_cookies_from(&login)
        .json(json!({"name":"CLI"}))
        .await
        .assert_status(423);
    let prompt = app.get(TOKENS).with_cookies_from(&login).await;
    prompt.assert_redirect_to("/app/confirm-password");
    let confirmed = app
        .post("/app/confirm-password")
        .with_cookies_from(&prompt)
        .form([("password", "password")])
        .await;
    confirmed.assert_redirect_to(TOKENS);
    app.post(TOKENS)
        .with_cookies_from(&confirmed)
        .json(json!({"name":""}))
        .await
        .assert_invalid_messages(&[("name", "Informe um nome")]);
    let created = app
        .post(TOKENS)
        .with_cookies_from(&confirmed)
        .json(json!({"name":"CLI","scopes":["*"]}))
        .await;
    created.assert_redirect_to(TOKENS);
    let page = app.get(TOKENS).with_cookies_from(&created).await;
    page.assert_inertia()
        .component("profile/tokens")
        .has_flash("personalToken")
        .equals("tokens.0.name", "CLI");
    app.get(TOKENS)
        .with_cookies_from(&page)
        .await
        .assert_inertia()
        .missing_flash("personalToken");
    let token = PersonalAccessToken::of(&owner).await?.pop().unwrap();
    assert!(token.can("account:read"));
    assert!(!token.can("other"));
    assert!(token.expires_at.is_some());

    let other = User::factory().create().await?;
    let foreign = PersonalAccessToken::create(&other, "Outro").await?;
    app.delete(format!("{TOKENS}/{}", foreign.into_token().id))
        .with_cookies_from(&page)
        .json(json!({}))
        .await
        .assert_not_found();
    app.delete(format!("{TOKENS}/{}", token.id))
        .with_cookies_from(&page)
        .json(json!({}))
        .await
        .assert_redirect_to(TOKENS);
    assert!(PersonalAccessToken::of(&owner).await?.is_empty());
    assert_eq!(PersonalAccessToken::of(&other).await?.len(), 1);
    Ok(())
}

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

#[laravel::test(app = common::create)]
async fn cancelling_a_password_prompt_releases_home_but_keeps_tokens_protected(
    app: Application,
) -> laravel::Result<()> {
    let confirm = "/app/confirm-password";
    app.delete(confirm).await.assert_redirect_to("/login");
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    let prompt = app.get(TOKENS).with_cookies_from(&login).await;
    prompt.assert_redirect_to(confirm);
    let page = app.get(confirm).with_cookies_from(&prompt).await;
    let intention = page.assert_inertia().prop("intention").unwrap().clone();
    assert!(intention.is_string());
    let cancelled = app
        .delete(confirm)
        .with_cookies_from(&page)
        .json(json!({"intention":intention}))
        .await;
    cancelled
        .assert_redirect_to("/app/account/security")
        .assert_session_missing("url.intended");
    for _ in 0..2 {
        app.get("/app").with_cookies_from(&cancelled).await.assert_ok();
    }
    app.get(TOKENS)
        .with_cookies_from(&cancelled)
        .await
        .assert_redirect_to(confirm);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn cancelling_an_old_prompt_does_not_discard_a_new_login_destination(app: Application) -> laravel::Result<()> {
    let confirm = "/app/confirm-password";
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    let prompt = app.get(TOKENS).with_cookies_from(&login).await;
    let page = app.get(confirm).with_cookies_from(&prompt).await;
    let intention = page.assert_inertia().prop("intention").unwrap().clone();
    let oauth = format!("{}/app/mcp/authorize?state=another", common::ISSUER);
    app.delete(confirm)
        .with_cookies_from(&page)
        .with_session(json!({"url":{"intended":oauth}}))
        .json(json!({"intention":intention}))
        .await
        .assert_redirect_to("/app/account/security")
        .assert_session_has("url.intended", oauth);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn identical_token_names_have_distinct_receipts_and_revocations(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    let confirmed = app
        .post("/app/confirm-password")
        .with_cookies_from(&login)
        .form([("password", "password")])
        .await;
    let first = PersonalAccessToken::create(&user, "CLI").await?;
    let second = app
        .post(TOKENS)
        .with_cookies_from(&confirmed)
        .json(json!({"name":"CLI"}))
        .await;
    let tokens = PersonalAccessToken::of(&user).await?;
    let second_id = tokens.iter().find(|token| token.id != first.token().id).unwrap().id;
    let page = app.get(TOKENS).with_cookies_from(&second).await;
    page.assert_inertia()
        .has_count("tokens", 2)
        .flash("personalToken.id", second_id)
        .has_flash("personalToken.value")
        .missing("tokens.0.value")
        .missing("tokens.1.value");
    app.delete(format!("{TOKENS}/{second_id}"))
        .with_cookies_from(&page)
        .json(json!({}))
        .await
        .assert_redirect_to(TOKENS);
    let remaining = app.get(TOKENS).with_cookies_from(&page).await;
    remaining
        .assert_inertia()
        .has_count("tokens", 1)
        .equals("tokens.0.id", first.token().id)
        .missing_flash("personalToken");
    Ok(())
}

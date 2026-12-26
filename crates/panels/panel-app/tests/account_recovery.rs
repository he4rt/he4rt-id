mod common;

use accounts::{User, recovery_codes, second_factor};
use laravel::testing::{TestResponse, prelude::*};
use panel_app::PanelAppServiceProvider;
use totp_rs::TOTP;

const PAGE: &str = "/app/two-factor";
const RECOVERY: &str = "/app/two-factor/recovery";
const CODES: &str = "/app/account/recovery-codes";
const AUTHENTICATOR: &str = "/app/account/factors/authenticator";
const SECURITY: &str = "/app/account/security";

fn identity() -> Application {
    app::testing::configure()
        .with_envs([("HE4RT_ID", "true"), ("SESSION_DRIVER", "database")])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

async fn password_login(app: &Application, user: &User) -> TestResponse {
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    login.assert_redirect_to(PAGE);
    login
}

/// Enroll an authenticator and return the verified session and the codes that came with it.
async fn enroll(app: &Application, session: &TestResponse) -> laravel::Result<(TestResponse, Vec<String>)> {
    let setup = app
        .post("/app/two-factor/totp/options")
        .with_cookies_from(session)
        .json(json!({}))
        .await;
    let totp = TOTP::from_url(setup.assert_ok().json()["uri"].as_str().unwrap())?;
    let code = totp.generate(laravel::now().timestamp().as_second().try_into()?);
    let verified = app
        .post("/app/two-factor/totp/verify")
        .with_cookies_from(&setup)
        .json(json!({ "code": code, "remember": false }))
        .await;
    verified.assert_ok().assert_header("cache-control", "no-store");
    let codes = serde_json::from_value(verified.json()["recoveryCodes"].clone())?;
    Ok((verified, codes))
}

#[laravel::test(app = common::create)]
async fn the_starter_has_no_recovery_codes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.post(RECOVERY).acting_as(&user).await.assert_not_found();
    app.post(CODES).acting_as(&user).await.assert_not_found();
    app.delete(AUTHENTICATOR).acting_as(&user).await.assert_not_found();
    Ok(())
}

#[laravel::test(app = identity)]
async fn a_recovery_code_replaces_the_second_factor_once(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let (_, codes) = enroll(&app, &password_login(&app, &user).await).await?;
    assert_eq!(codes.len(), 10);
    assert!(User::find_or_fail(user.id).await?.two_factor.is_some());
    app.assert_database_count("authenticators", 0).await;

    app.post(RECOVERY)
        .json(json!({ "code": codes[0] }))
        .await
        .assert_unauthorized();
    let login = password_login(&app, &user).await;
    app.get(PAGE)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("recoveryEnabled", true)
        .equals("canEnroll", false);
    let recovered = app
        .post(RECOVERY)
        .with_cookies_from(&login)
        .json(json!({ "code": codes[0] }))
        .await;
    recovered
        .assert_ok()
        .assert_json_path("redirect", "/app")
        .assert_json_path("recoveryCodes", None::<Vec<String>>);
    app.get(SECURITY)
        .with_cookies_from(&recovered)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("recoveryCodes", 9)
        .equals("recentProof", true);

    let login = password_login(&app, &user).await;
    app.post(RECOVERY)
        .with_cookies_from(&login)
        .json(json!({ "code": codes[0] }))
        .await
        .assert_invalid(&["code"]);
    app.get(SECURITY)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to(PAGE);
    Ok(())
}

#[laravel::test(app = identity)]
async fn guessing_recovery_codes_is_throttled(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let (_, codes) = enroll(&app, &password_login(&app, &user).await).await?;
    let login = password_login(&app, &user).await;
    for _ in 0..5 {
        app.post(RECOVERY)
            .with_cookies_from(&login)
            .json(json!({ "code": "0000-0000-0000-0000" }))
            .await
            .assert_invalid(&["code"]);
    }
    app.post(RECOVERY)
        .with_cookies_from(&login)
        .json(json!({ "code": codes[0] }))
        .await
        .assert_too_many_requests();
    Ok(())
}

#[laravel::test(app = identity)]
async fn credentials_change_only_after_a_recent_second_factor(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let (verified, codes) = enroll(&app, &password_login(&app, &user).await).await?;
    let password_only = password_login(&app, &user).await;
    for request in [app.post(CODES), app.delete(AUTHENTICATOR)] {
        request
            .with_cookies_from(&password_only)
            .json(json!({}))
            .await
            .assert_redirect_to(PAGE);
    }

    let issued = app.post(CODES).with_cookies_from(&verified).json(json!({})).await;
    issued.assert_ok().assert_header("cache-control", "no-store");
    let issued: Vec<String> = serde_json::from_value(issued.json()["recoveryCodes"].clone())?;
    assert!(!recovery_codes::redeem(user.id, &codes[0]).await?);
    assert!(recovery_codes::redeem(user.id, &issued[0]).await?);

    app.travel(10.minutes());
    app.get(SECURITY)
        .with_cookies_from(&verified)
        .await
        .assert_inertia()
        .equals("recentProof", false);
    for request in [app.post(CODES), app.delete(AUTHENTICATOR)] {
        request
            .with_cookies_from(&verified)
            .json(json!({}))
            .await
            .assert_invalid(&["confirmed"]);
    }
    assert!(second_factor::totp_enrolled(user.id).await?);
    assert_eq!(recovery_codes::remaining(user.id).await?, 9);
    Ok(())
}

#[laravel::test(app = identity)]
async fn removing_the_only_factor_requires_a_new_one_with_new_codes(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let (verified, old) = enroll(&app, &password_login(&app, &user).await).await?;
    app.delete("/app/account/factors/password")
        .with_cookies_from(&verified)
        .json(json!({}))
        .await
        .assert_not_found();
    let removed = app
        .delete(AUTHENTICATOR)
        .with_cookies_from(&verified)
        .json(json!({}))
        .await;
    removed.assert_redirect_to(format!("{PAGE}?setup=1"));
    app.get(SECURITY)
        .with_cookies_from(&removed)
        .await
        .assert_redirect_to(PAGE);

    let (verified, new) = enroll(&app, &removed).await?;
    app.get(SECURITY).with_cookies_from(&verified).await.assert_ok();
    assert!(!recovery_codes::redeem(user.id, &old[0]).await?);
    assert!(recovery_codes::redeem(user.id, &new[0]).await?);
    Ok(())
}

#[laravel::test(app = identity)]
async fn both_generations_of_authenticators_reject_reused_codes(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    for legacy in [true, false] {
        let user = User::factory().create().await?;
        let code = if legacy {
            let (secret, uri) = second_factor::setup(&user)?;
            let totp = TOTP::from_url(uri)?;
            let now = laravel::now().timestamp().as_second() as u64;
            assert!(second_factor::verify(user.id, Some(&secret), &totp.generate(now)).await?);
            app.travel(30.seconds());
            totp.generate(now + 30)
        } else {
            enroll(&app, &password_login(&app, &user).await).await?;
            app.travel(30.seconds());
            User::find_or_fail(user.id).await?.two_factor.unwrap().current_code()
        };
        let login = password_login(&app, &user).await;
        let verify = "/app/two-factor/totp/verify";
        let fields = json!({"code":code,"remember":false});
        app.post(verify)
            .with_cookies_from(&login)
            .json(fields.clone())
            .await
            .assert_ok();
        let again = password_login(&app, &user).await;
        app.post(verify)
            .with_cookies_from(&again)
            .json(fields)
            .await
            .assert_invalid(&["code"]);
    }
    Ok(())
}

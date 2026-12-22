mod common;

use accounts::User;
use laravel::testing::prelude::*;
use panel_app::PanelAppServiceProvider;
use totp_rs::TOTP;

const PROOF: &str = "/app/identity-proof";
const TX: &str = "txQVEfr1kAuK0CrKwff8CSTFBu8zWyzIhTnQ7laieFg";

fn identity() -> Application {
    identity_app("false")
}

fn password_only() -> Application {
    identity_app("true")
}

fn identity_app(password_only: &str) -> Application {
    app::testing::configure()
        .with_envs([("HE4RT_ID", "true"), ("HE4RT_ID_LOCAL_PASSWORD_ONLY", password_only)])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

#[laravel::test(app = common::create)]
async fn the_default_panel_never_exposes_identity_proofs(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.get(PROOF).acting_as(&user).await.assert_not_found();
    Ok(())
}

#[laravel::test(app = identity)]
async fn password_login_preserves_its_attempt_and_partial_sessions_can_end(app: Application) -> laravel::Result<()> {
    app.get(PROOF)
        .header("Accept", "application/json")
        .await
        .assert_unauthorized();
    let user = User::factory().create().await?;
    let authenticated = app
        .post(format!("/login?tx={TX}"))
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    authenticated.assert_redirect_to(format!("/app/two-factor?tx={TX}"));
    app.get(PROOF)
        .with_cookies_from(&authenticated)
        .await
        .assert_json_path("auth_time", None::<i64>);
    let logout = app.post("/app/logout").with_cookies_from(&authenticated).await;
    logout.assert_guest().assert_redirect_to("/login");
    app.get(PROOF)
        .with_cookies_from(&authenticated)
        .await
        .assert_redirect_to("/login");
    Ok(())
}

#[laravel::test(app = identity)]
async fn proof_requires_a_real_factor_survives_session_renewal_and_expires_on_logout(
    app: Application,
) -> laravel::Result<()> {
    app.freeze_time();
    app.get("/register").await.assert_inertia().equals("he4rtId", true);
    let registration = app
        .post(format!("/register?tx={TX}"))
        .form([
            ("name", "Pessoa Simulada"),
            ("email", "integracao@example.org"),
            ("password", "password-demo"),
            ("password_confirmation", "password-demo"),
        ])
        .await;
    registration.assert_redirect_to(format!("/app/two-factor?tx={TX}"));
    app.get("/app/two-factor")
        .with_cookies_from(&registration)
        .await
        .assert_inertia()
        .equals("rememberDays", 0)
        .equals("totpEnabled", true);
    let setup = app
        .post("/app/two-factor/totp/options")
        .with_cookies_from(&registration)
        .json(json!({}))
        .await;
    setup.assert_ok();
    let totp = TOTP::from_url(setup.json()["uri"].as_str().unwrap())?;
    let timestamp = laravel::now().timestamp().as_second();
    let verified = app
        .post("/app/two-factor/totp/verify")
        .with_cookies_from(&setup)
        .json(json!({"code":totp.generate(timestamp.try_into()?), "remember":true}))
        .await;
    verified.assert_ok().assert_cookie_missing("trusted_browser");
    let user = User::query().first_or_fail().await?;
    app.get(PROOF)
        .with_cookies_from(&verified)
        .await
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_json_path("user_id", user.id)
        .assert_json_path("name", "Pessoa Simulada")
        .assert_json_path("email", "integracao@example.org")
        .assert_json_path("auth_time", timestamp)
        .assert_json_missing_path("password")
        .assert_json_missing_path("is_admin");
    app.assert_database_count("teams", 0).await;
    app.get(PROOF)
        .with_cookies_from(&setup)
        .await
        .assert_redirect_to("/login");
    app.travel(11.minutes());
    app.get(PROOF)
        .with_cookies_from(&verified)
        .await
        .assert_json_path("auth_time", timestamp);
    app.post("/app/logout")
        .with_cookies_from(&verified)
        .await
        .assert_guest();
    app.get(PROOF)
        .with_cookies_from(&verified)
        .await
        .assert_redirect_to("/login");
    Ok(())
}

#[laravel::test(app = password_only)]
async fn local_password_login_requires_a_password_and_preserves_the_attempt(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    app.get(PROOF).acting_as(&user).await.assert_redirect_to("/login");
    let login = app
        .post(format!("/login?tx={TX}"))
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    login.assert_redirect_to(format!("/app?tx={TX}"));
    let signed_in = laravel::now().timestamp().as_second();
    app.travel(11.minutes());
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_json_path("user_id", user.id)
        .assert_json_path("password_only", true)
        .assert_json_path("auth_time", signed_in);
    app.post("/app/logout").with_cookies_from(&login).await.assert_guest();
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/login");
    Ok(())
}

#[laravel::test(app = password_only)]
async fn local_registration_opens_the_identity_dashboard_without_a_team(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let registration = app
        .post("/register")
        .form([
            ("name", "Pessoa Simulada"),
            ("email", "local@example.test"),
            ("password", "password-demo"),
            ("password_confirmation", "password-demo"),
        ])
        .await;
    registration.assert_redirect_to("/app");
    app.get(PROOF)
        .with_cookies_from(&registration)
        .await
        .assert_json_path("auth_time", laravel::now().timestamp().as_second());
    app.assert_database_count("teams", 0).await;
    Ok(())
}

#[laravel::test(app = password_only)]
async fn suspension_and_reactivation_never_restore_an_old_session(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let fields = [("email", user.email.as_str()), ("password", "password")];
    let login = app.post("/login").form(fields).await;
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_json_path("identity_version", 0)
        .assert_json_path("can_admin", false);
    assert!(accounts::actions::set_suspension(&admin, &user, true).await?);
    app.post("/login")
        .form(fields)
        .await
        .assert_guest()
        .assert_invalid(&["email"]);
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/login");
    assert!(accounts::actions::set_suspension(&admin, &user, false).await?);
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/login");
    let fresh = app.post("/login").form(fields).await;
    app.get(PROOF)
        .with_cookies_from(&fresh)
        .await
        .assert_json_path("identity_version", 2);
    app.get("/app/account/security")
        .with_cookies_from(&fresh)
        .await
        .assert_ok();
    app.post("/app/two-factor/options")
        .with_cookies_from(&fresh)
        .json(json!({}))
        .await
        .assert_not_found();
    app.post("/login/passkey/options")
        .json(json!({"email":user.email}))
        .await
        .assert_not_found();
    Ok(())
}

#[laravel::test(app = password_only)]
async fn suspended_password_attempts_are_throttled(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    assert!(accounts::actions::set_suspension(&admin, &user, true).await?);
    let fields = [("email", user.email.as_str()), ("password", "password")];
    for _ in 0..5 {
        app.post("/login").form(fields).await.assert_invalid(&["email"]);
    }
    app.post("/login")
        .form(fields)
        .await
        .assert_invalid_messages(&[("email", "Muitas tentativas")]);
    Ok(())
}

fn database_sessions() -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("HE4RT_ID_LOCAL_PASSWORD_ONLY", "true"),
            ("SESSION_DRIVER", "database"),
            ("SESSION_ENCRYPT", "true"),
        ])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

const SESSIONS: &str = "/app/account/sessions";
const SECURITY: &str = "/app/account/security";
const PROFILE: &str = "/app/account/profile";
const AVATAR: &str = "/app/account/avatar";

#[laravel::test(app = database_sessions)]
async fn a_member_revokes_a_single_owned_browser_then_all_sessions(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let fields = [("email", user.email.as_str()), ("password", "password")];
    let first = app.post("/login").form(fields).await;
    let second = app
        .post("/login")
        .header("User-Agent", "Firefox/100.0")
        .form(fields)
        .await;
    let outsider = app
        .post("/login")
        .form([("email", stranger.email.as_str()), ("password", "password")])
        .await;

    let response = app.get(SECURITY).with_cookies_from(&first).await;
    let page = response.assert_inertia();
    page.component("profile/security")
        .equals("passwordOnly", true)
        .has_count("devices", 2)
        .missing("devices.0.userAgent")
        .missing("devices.0.payload")
        .missing("devices.0.id");
    let devices = page.prop("devices").unwrap().as_array().unwrap();
    let second_handle = devices.iter().find(|device| device["current"] == false).unwrap();
    assert_eq!(second_handle["browser"], "Firefox");
    app.get(PROOF)
        .with_cookies_from(&second)
        .await
        .assert_ok()
        .assert_json_path("device", second_handle["handle"].clone());
    let target = format!("{SESSIONS}/{}", second_handle["handle"].as_str().unwrap());
    app.delete(&target)
        .with_cookies_from(&outsider)
        .json(json!({}))
        .await
        .assert_not_found();
    app.delete(&target)
        .with_cookies_from(&second)
        .json(json!({}))
        .await
        .assert_not_found();
    app.delete(&target)
        .with_cookies_from(&first)
        .json(json!({}))
        .await
        .assert_redirect_to(SECURITY);
    app.get(PROOF)
        .with_cookies_from(&second)
        .await
        .assert_redirect_to("/login");
    app.get(PROOF).with_cookies_from(&first).await.assert_ok();
    let other = app.post("/login").form(fields).await;
    app.delete(SESSIONS)
        .with_cookies_from(&first)
        .json(json!({}))
        .await
        .assert_redirect_to("/login")
        .assert_guest();
    for session in [&first, &other] {
        app.get(PROOF)
            .with_cookies_from(session)
            .await
            .assert_redirect_to("/login");
    }
    app.get(PROOF).with_cookies_from(&outsider).await.assert_ok();
    assert_eq!(User::find_or_fail(user.id).await?.identity_version, 1);
    Ok(())
}

#[laravel::test(app = database_sessions)]
async fn account_changes_keep_the_current_browser_and_invalidate_old_credentials(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let fields = [("email", user.email.as_str()), ("password", "password")];
    let login = app.post("/login").form(fields).await;
    let other = app.post("/login").form(fields).await;
    app.put(AVATAR)
        .with_cookies_from(&login)
        .form([("avatar", "https://avatars.example")])
        .await
        .assert_invalid(&["avatar"]);
    let avatar = app
        .put(AVATAR)
        .with_cookies_from(&login)
        .form([("avatar", "heart")])
        .await;
    avatar.assert_redirect_to(PROFILE);
    app.get(PROOF)
        .with_cookies_from(&avatar)
        .await
        .assert_json_path("avatar", "heart");
    app.get(PROFILE)
        .with_cookies_from(&avatar)
        .await
        .assert_inertia()
        .equals("account.avatar", "heart")
        .equals("status", "Avatar atualizado.");
    let update = app
        .put(PROFILE)
        .with_cookies_from(&avatar)
        .form([
            ("name", "Marina"),
            ("email", "marina@example.test"),
            ("current_password", "password"),
        ])
        .await;
    update.assert_redirect_to(PROFILE);
    app.get(PROOF)
        .with_cookies_from(&update)
        .await
        .assert_json_path("name", "Marina")
        .assert_json_path("email", "marina@example.test");
    let changed = app
        .put(SECURITY)
        .with_cookies_from(&update)
        .form([
            ("current_password", "password"),
            ("password", "test-password"),
            ("password_confirmation", "test-password"),
        ])
        .await;
    changed.assert_redirect_to(SECURITY);
    app.get(PROOF)
        .with_cookies_from(&changed)
        .await
        .assert_json_path("identity_version", 1);
    app.get(SECURITY).with_cookies_from(&changed).await.assert_ok();
    app.get(PROOF)
        .with_cookies_from(&other)
        .await
        .assert_redirect_to("/login");
    Ok(())
}

#[laravel::test(app = database_sessions)]
async fn password_recovery_rotates_the_identity_and_consumes_the_link(app: Application) -> laravel::Result<()> {
    let mail = laravel::mail::fake();
    let user = User::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    app.post("/forgot-password")
        .form([("email", user.email.as_str())])
        .await
        .assert_redirect_to("/forgot-password");
    let emails = mail.queued::<laravel::auth::ResetPasswordEmail>();
    let fields = [
        ("email", user.email.as_str()),
        ("token", emails[0].mailable().token.as_str()),
        ("password", "new-password"),
        ("password_confirmation", "new-password"),
    ];
    app.post("/reset-password")
        .form(fields)
        .await
        .assert_redirect_to("/login");
    app.get(PROOF)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/login");
    app.post("/reset-password")
        .form(fields)
        .await
        .assert_invalid(&["email"]);
    assert_eq!(User::find_or_fail(user.id).await?.identity_version, 1);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn new_account_mutations_are_limited_to_the_identity_panel(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.put(AVATAR).await.assert_redirect_to("/login");
    app.delete(SESSIONS).await.assert_redirect_to("/login");
    app.delete(format!("{SESSIONS}/nothing"))
        .await
        .assert_redirect_to("/login");
    app.put(AVATAR).acting_as(&user).await.assert_not_found();
    app.delete(SESSIONS).acting_as(&user).await.assert_not_found();
    app.delete(format!("{SESSIONS}/nothing"))
        .acting_as(&user)
        .await
        .assert_not_found();
    Ok(())
}

const GRANT: &str = "/app/account/grants/academy";

#[laravel::test(app = common::create)]
async fn the_starter_does_not_offer_grant_management(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.delete(GRANT).acting_as(&user).await.assert_not_found();
    Ok(())
}

#[laravel::test(app = database_sessions)]
async fn withdrawing_access_requires_verified_login_and_explicit_confirmation(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.delete(GRANT).await.assert_redirect_to("/login");
    app.delete(GRANT)
        .acting_as(&user)
        .await
        .assert_redirect_to("/app/two-factor");
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    app.delete(GRANT)
        .with_cookies_from(&login)
        .json(serde_json::json!({"confirmed": false}))
        .await
        .assert_invalid(&["confirmed"]);
    app.assert_database_count("identity_activity", 0).await;
    Ok(())
}

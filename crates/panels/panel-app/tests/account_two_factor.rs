use accounts::{User, flags, passkeys, second_factor};
use laravel::feature;
use laravel::testing::{TestResponse, prelude::*};
use panel_app::PanelAppServiceProvider;
use serde_json::Value;
use teams::Team;
use totp_rs::TOTP;
use webauthn_authenticator_rs::prelude::{Url, WebauthnAuthenticator};
use webauthn_authenticator_rs::softpasskey::SoftPasskey;

const ORIGIN: &str = "http://localhost:8000";
const PAGE: &str = "/app/two-factor";
const OPTIONS: &str = "/app/two-factor/options";
const VERIFY: &str = "/app/two-factor/verify";
const LOGIN_OPTIONS: &str = "/login/passkey/options";
const LOGIN_VERIFY: &str = "/login/passkey/verify";
const TOTP_OPTIONS: &str = "/app/two-factor/totp/options";
const TOTP_VERIFY: &str = "/app/two-factor/totp/verify";

fn create() -> Application {
    application("memory")
}

fn cookie_sessions() -> Application {
    application("cookie")
}

fn application(driver: &str) -> Application {
    app::testing::configure()
        .with_envs([("APP_URL", ORIGIN), ("SESSION_DRIVER", driver)])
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
    login.assert_authenticated_as(user);
    login
}

async fn options(app: &Application, login: &TestResponse) -> TestResponse {
    let challenge = app.post(OPTIONS).with_cookies_from(login).json(json!({})).await;
    challenge.assert_ok().assert_session_present("passkey_challenge");
    challenge
}

fn credential(key: &mut SoftPasskey, challenge: &TestResponse) -> laravel::Result<Value> {
    challenge
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_json_missing_path("state")
        .assert_json_missing_path("nonce")
        .assert_json_path_where("publicKey.challenge", |challenge: String| !challenge.is_empty());
    let origin = Url::parse(ORIGIN)?;
    let options = json!({ "publicKey": challenge.json()["publicKey"] });
    Ok(if challenge.json()["mode"] == "register" {
        serde_json::to_value(key.do_registration(origin, serde_json::from_value(options)?)?)?
    } else {
        serde_json::to_value(key.do_authentication(origin, serde_json::from_value(options)?)?)?
    })
}

async fn enroll(app: &Application, user: &User) -> laravel::Result<SoftPasskey> {
    let mut key = SoftPasskey::new(true);
    let login = password_login(app, user).await;
    let challenge = options(app, &login).await;
    challenge.assert_json_path("mode", "register");
    app.post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": credential(&mut key, &challenge)?, "remember": false }))
        .await
        .assert_ok()
        .assert_json_path("redirect", "/app")
        .assert_session_missing("passkey_challenge");
    assert!(passkeys::enrolled(user.id).await?);
    Ok(key)
}

#[laravel::test(app = create)]
async fn enrollment_is_only_for_authenticated_users_with_a_recent_password(app: Application) -> laravel::Result<()> {
    app.get(PAGE).await.assert_redirect_to("/login");
    for path in [OPTIONS, VERIFY, TOTP_OPTIONS, TOTP_VERIFY] {
        app.post(path).json(json!({})).await.assert_unauthorized();
    }
    let user = User::factory().create().await?;
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("two-factor/challenge")
        .equals("registration", true)
        .equals("recentPassword", false)
        .equals("canEnroll", false)
        .equals("totpEnabled", false)
        .equals("totpEnrolled", false)
        .has("rememberDays")
        .missing("state");
    app.post(OPTIONS)
        .acting_as(&user)
        .json(json!({}))
        .await
        .assert_invalid(&["credential"])
        .assert_session_missing("passkey_challenge");
    for path in [LOGIN_OPTIONS, LOGIN_VERIFY] {
        app.post(path).acting_as(&user).await.assert_redirect_to("/app");
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn an_authenticator_app_is_only_available_when_two_factor_is_enabled(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = password_login(&app, &user).await;
    app.post(TOTP_OPTIONS)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_not_found();
    app.post(TOTP_VERIFY)
        .with_cookies_from(&login)
        .json(json!({ "code": "123456", "remember": false }))
        .await
        .assert_not_found();
    assert!(!second_factor::totp_enrolled(user.id).await?);
    Ok(())
}

fn code(totp: &TOTP) -> String {
    totp.generate(laravel::now().timestamp().as_second().try_into().unwrap())
}

#[laravel::test(app = create)]
async fn disabling_two_factor_keeps_passkey_enrollment_available_to_authenticator_users(
    app: Application,
) -> laravel::Result<()> {
    app.freeze_time();
    feature::fake(flags::two_factor, true);
    let user = User::factory().create().await?;
    let (secret, uri) = second_factor::setup(&user)?;
    assert!(second_factor::verify(user.id, Some(&secret), &code(&TOTP::from_url(uri)?)).await?);
    feature::fake(flags::two_factor, false);
    enroll(&app, &user).await?;
    assert!(second_factor::totp_enrolled(user.id).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn authenticator_setup_requires_proof_and_future_sign_ins_require_a_fresh_code(
    app: Application,
) -> laravel::Result<()> {
    app.freeze_time();
    feature::fake(flags::two_factor, true);
    let user = User::factory().create().await?;
    Team::factory().for_(Team::owner, &user).create().await?;
    let login = password_login(&app, &user).await;
    login.assert_redirect_to(PAGE);
    let setup = app.post(TOTP_OPTIONS).with_cookies_from(&login).json(json!({})).await;
    setup.assert_ok().assert_header("cache-control", "no-store");
    let totp = TOTP::from_url(setup.json()["uri"].as_str().unwrap())?;
    setup.assert_json_path("secret", totp.get_secret_base32());
    assert!(!second_factor::totp_enrolled(user.id).await?);

    app.post(TOTP_VERIFY)
        .with_cookies_from(&setup)
        .json(json!({ "code": "abcdef", "remember": false }))
        .await
        .assert_invalid(&["code"]);
    let initial = code(&totp);
    let enrolled = app
        .post(TOTP_VERIFY)
        .with_cookies_from(&setup)
        .json(json!({ "code": initial, "remember": false }))
        .await;
    enrolled.assert_ok().assert_json_path("redirect", "/app");
    assert!(second_factor::totp_enrolled(user.id).await?);
    app.get("/app").with_cookies_from(&enrolled).await.assert_ok();

    let login = password_login(&app, &user).await;
    app.get(PAGE)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("totpEnrolled", true)
        .equals("canEnroll", false)
        .missing("secret")
        .missing("uri");
    app.post(OPTIONS)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_invalid(&["credential"]);
    app.post(TOTP_OPTIONS)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_invalid(&["code"]);
    app.post(TOTP_VERIFY)
        .with_cookies_from(&login)
        .json(json!({ "code": initial, "remember": false }))
        .await
        .assert_invalid(&["code"]);
    app.get("/app").with_cookies_from(&login).await.assert_redirect_to(PAGE);

    app.travel(30.seconds());
    let verified = app
        .post(TOTP_VERIFY)
        .with_cookies_from(&login)
        .json(json!({ "code": code(&totp), "remember": false }))
        .await;
    verified.assert_ok().assert_json_path("redirect", "/app");
    app.get("/app").with_cookies_from(&verified).await.assert_ok();
    Ok(())
}

#[laravel::test(app = create)]
async fn an_unverified_password_login_cannot_use_totp_setup_to_bypass_an_existing_passkey(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    enroll(&app, &user).await?;
    feature::fake(flags::two_factor, true);
    let login = password_login(&app, &user).await;
    app.post(TOTP_OPTIONS)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_invalid(&["code"]);
    assert!(!second_factor::totp_enrolled(user.id).await?);
    app.get("/app").with_cookies_from(&login).await.assert_redirect_to(PAGE);
    Ok(())
}

#[laravel::test(app = create)]
async fn passkeys_support_optional_enrollment_and_primary_login_with_either_flag_value(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Team::factory().for_(Team::owner, &user).create().await?;
    let mut key = enroll(&app, &user).await?;
    for required in [false, true] {
        feature::fake(flags::two_factor, required);
        let challenge = app
            .post(LOGIN_OPTIONS)
            .json(json!({ "email": user.email.to_uppercase() }))
            .await;
        challenge
            .assert_ok()
            .assert_json_path("mode", "authenticate")
            .assert_guest();
        let input = json!({ "credential": credential(&mut key, &challenge)?, "remember": false });
        let verified = app.post(LOGIN_VERIFY).with_cookies_from(&challenge).json(&input).await;
        verified
            .assert_ok()
            .assert_authenticated_as(&user)
            .assert_json_path("redirect", "/app")
            .assert_session_missing("passkey_challenge");
        app.get("/app").with_cookies_from(&verified).await.assert_ok();
        app.post(LOGIN_VERIFY)
            .with_cookies_from(&challenge)
            .json(&input)
            .await
            .assert_invalid(&["credential"])
            .assert_guest();
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn a_password_login_can_be_completed_with_an_existing_passkey(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Team::factory().for_(Team::owner, &user).create().await?;
    let mut key = enroll(&app, &user).await?;
    feature::fake(flags::two_factor, true);
    let login = password_login(&app, &user).await;
    login.assert_redirect_to(PAGE);
    app.get(PAGE)
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("registration", false)
        .equals("totpEnabled", true);
    let challenge = options(&app, &login).await;
    challenge.assert_json_path("mode", "authenticate");
    let verified = app
        .post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": credential(&mut key, &challenge)?, "remember": true }))
        .await;
    verified.assert_ok().assert_json_path("redirect", "/app");
    app.get("/app").with_cookies_from(&verified).await.assert_ok();
    Ok(())
}

#[laravel::test(app = create)]
async fn unknown_and_unenrolled_addresses_receive_the_same_error_and_are_throttled(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let unknown = app
        .post(LOGIN_OPTIONS)
        .json(json!({ "email": "unknown@example.org" }))
        .await;
    unknown.assert_invalid(&["email"]).assert_guest();
    for _ in 0..4 {
        let response = app.post(LOGIN_OPTIONS).json(json!({ "email": user.email })).await;
        response
            .assert_invalid(&["email"])
            .assert_session_missing("passkey_challenge")
            .assert_guest();
        assert_eq!(response.json(), unknown.json());
    }
    app.post(LOGIN_OPTIONS)
        .json(json!({ "email": user.email }))
        .await
        .assert_too_many_requests();
    Ok(())
}

#[laravel::test(app = create)]
async fn failed_verification_consumes_the_challenge_even_for_a_stale_session_snapshot(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = password_login(&app, &user).await;
    let challenge = options(&app, &login).await;
    let valid = credential(&mut SoftPasskey::new(true), &challenge)?;
    app.post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": { "id": "invalid" }, "remember": true }))
        .await
        .assert_invalid(&["credential"])
        .assert_session_missing("passkey_challenge");
    app.post(VERIFY)
        .with_cookies_from(&challenge)
        .with_session(json!({ "passkey_challenge": challenge.session("passkey_challenge") }))
        .json(json!({ "credential": valid, "remember": true }))
        .await
        .assert_invalid(&["credential"]);
    assert!(!passkeys::enrolled(user.id).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn a_challenge_expires_after_five_minutes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = password_login(&app, &user).await;
    let challenge = options(&app, &login).await;
    let valid = credential(&mut SoftPasskey::new(true), &challenge)?;
    app.travel(6.minutes());
    app.post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": valid, "remember": false }))
        .await
        .assert_invalid(&["credential"])
        .assert_session_missing("passkey_challenge");
    assert!(!passkeys::enrolled(user.id).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn password_confirmation_must_still_be_recent_at_enrollment_completion(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = password_login(&app, &user).await;
    app.travel(8.minutes());
    let challenge = options(&app, &login).await;
    let valid = credential(&mut SoftPasskey::new(true), &challenge)?;
    app.travel(3.minutes());
    app.post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": valid, "remember": false }))
        .await
        .assert_invalid(&["credential"]);
    assert!(!passkeys::enrolled(user.id).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn challenges_cannot_cross_accounts_or_login_and_enrollment_routes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let login = password_login(&app, &user).await;
    let other_login = password_login(&app, &other).await;
    let challenge = options(&app, &login).await;
    let valid = credential(&mut SoftPasskey::new(true), &challenge)?;
    app.post(VERIFY)
        .with_cookies_from(&other_login)
        .with_session(json!({ "passkey_challenge": challenge.session("passkey_challenge") }))
        .json(json!({ "credential": valid, "remember": false }))
        .await
        .assert_invalid(&["credential"]);
    let challenge = options(&app, &login).await;
    let valid = credential(&mut SoftPasskey::new(true), &challenge)?;
    app.post(LOGIN_VERIFY)
        .with_session(json!({ "passkey_challenge": challenge.session("passkey_challenge") }))
        .json(json!({ "credential": valid, "remember": false }))
        .await
        .assert_invalid(&["credential"])
        .assert_guest();
    assert!(!passkeys::enrolled(user.id).await?);
    assert!(!passkeys::enrolled(other.id).await?);
    Ok(())
}

#[laravel::test(app = cookie_sessions)]
async fn cookie_sessions_never_carry_a_passkey_challenge(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.post(LOGIN_OPTIONS)
        .json(json!({ "email": user.email }))
        .await
        .assert_status(503)
        .assert_session_missing("passkey_challenge");
    app.post(OPTIONS)
        .acting_as(&user)
        .json(json!({}))
        .await
        .assert_status(503)
        .assert_session_missing("passkey_challenge");
    Ok(())
}

fn short_trust() -> Application {
    app::testing::configure()
        .with_envs([("TWO_FACTOR_REMEMBER_DAYS", "2")])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

async fn remember_browser(app: &Application, user: &User) -> laravel::Result<String> {
    let login = password_login(app, user).await;
    let setup = app.post(TOTP_OPTIONS).with_cookies_from(&login).json(json!({})).await;
    let totp = TOTP::from_url(setup.json()["uri"].as_str().unwrap())?;
    let verified = app
        .post(TOTP_VERIFY)
        .with_cookies_from(&setup)
        .json(json!({"code": code(&totp), "remember": true}))
        .await;
    verified.assert_ok().assert_cookie_present("trusted_browser");
    Ok(verified.cookie("trusted_browser").unwrap())
}

#[laravel::test(app = short_trust)]
async fn trust_is_opt_in_limited_to_one_account_and_expires_without_sliding(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    feature::fake(flags::two_factor, true);
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let cookie = remember_browser(&app, &user).await?;
    app.get(PAGE)
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("rememberDays", 2);
    app.get("/app")
        .cookie("trusted_browser", &cookie)
        .await
        .assert_redirect_to("/login");
    password_login(&app, &user).await.assert_redirect_to(PAGE);
    app.travel(1.days());
    for (account, destination) in [(&user, "/app"), (&other, PAGE)] {
        app.post("/login")
            .cookie("trusted_browser", &cookie)
            .form([("email", account.email.as_str()), ("password", "password")])
            .await
            .assert_redirect_to(destination)
            .assert_cookie_missing("trusted_browser");
    }
    app.travel(2.days());
    app.post("/login")
        .cookie("trusted_browser", &cookie)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to(PAGE);
    Ok(())
}

#[laravel::test(app = create)]
async fn password_changes_revoke_browser_trust_and_pending_users_cannot_edit_accounts(
    app: Application,
) -> laravel::Result<()> {
    app.freeze_time();
    feature::fake(flags::two_factor, true);
    let user = User::factory().create().await?;
    let cookie = remember_browser(&app, &user).await?;
    let login = password_login(&app, &user).await;
    let change = [
        ("current_password", "password"),
        ("password", "changed-password"),
        ("password_confirmation", "changed-password"),
    ];
    app.put("/app/account/security")
        .with_cookies_from(&login)
        .form(change)
        .await
        .assert_redirect_to(PAGE);
    let login = app
        .post("/login")
        .cookie("trusted_browser", &cookie)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    login.assert_redirect_to("/app");
    app.post(OPTIONS)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_invalid(&["credential"]);
    app.put("/app/account/security")
        .with_cookies_from(&login)
        .form(change)
        .await
        .assert_redirect_to("/app/account/security");
    app.post("/login")
        .cookie("trusted_browser", &cookie)
        .form([("email", user.email.as_str()), ("password", "changed-password")])
        .await
        .assert_redirect_to(PAGE);
    Ok(())
}

#[laravel::test(app = create)]
async fn new_accounts_must_complete_verification_before_team_onboarding(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    feature::fake(flags::two_factor, true);
    let registration = app
        .post("/register")
        .form([
            ("name", "Ari Souza"),
            ("email", "ari@example.org"),
            ("password", "private-example"),
            ("password_confirmation", "private-example"),
        ])
        .await;
    registration.assert_redirect_to(PAGE);
    app.get("/app/teams/create")
        .with_cookies_from(&registration)
        .await
        .assert_redirect_to(PAGE);
    app.post("/app/teams")
        .with_cookies_from(&registration)
        .form([("name", "Oficina"), ("slug", "oficina"), ("color", "teal")])
        .await
        .assert_redirect_to(PAGE);
    app.assert_database_count("teams", 0).await;

    let setup = app
        .post(TOTP_OPTIONS)
        .with_cookies_from(&registration)
        .json(json!({}))
        .await;
    setup.assert_ok();
    let totp = TOTP::from_url(setup.json()["uri"].as_str().unwrap())?;
    let verified = app
        .post(TOTP_VERIFY)
        .with_cookies_from(&setup)
        .json(json!({ "code": code(&totp), "remember": false }))
        .await;
    verified.assert_ok().assert_json_path("redirect", "/app");
    app.get("/app")
        .with_cookies_from(&verified)
        .await
        .assert_redirect_to("/app/teams/create");
    app.get("/app/teams/create")
        .with_cookies_from(&verified)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/create")
        .has_count("account.teams", 0);
    Ok(())
}

fn identity() -> Application {
    app::testing::configure()
        .with_envs([
            ("APP_URL", ORIGIN),
            ("HE4RT_ID", "true"),
            ("SESSION_DRIVER", "database"),
        ])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

#[laravel::test(app = identity)]
async fn an_identity_passkey_is_a_second_factor_and_never_skips_the_password(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut key = enroll(&app, &user).await?;
    app.post(LOGIN_OPTIONS)
        .json(json!({"email": user.email}))
        .await
        .assert_not_found();
    let login = password_login(&app, &user).await;
    app.get("/app/account/security")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to(PAGE);
    let challenge = options(&app, &login).await;
    let verified = app
        .post(VERIFY)
        .with_cookies_from(&challenge)
        .json(json!({ "credential": credential(&mut key, &challenge)?, "remember": true }))
        .await;
    verified.assert_ok().assert_cookie_missing("trusted_browser");
    app.get("/app/account/security")
        .with_cookies_from(&verified)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("passkeyEnrolled", true)
        .equals("passwordOnly", false);
    Ok(())
}

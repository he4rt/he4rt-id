mod common;

use accounts::User;
use common::create;
use laravel::auth::ResetPasswordEmail;
use laravel::testing::prelude::*;
use laravel::{feature, mail};

#[laravel::test(app = create)]
async fn guests_can_open_the_auth_pages(app: Application) {
    app.get("/login")
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/login")
        .equals("flags.registrationEnabled", true);
    for (path, page) in [
        ("/register", "auth/register"),
        ("/forgot-password", "auth/forgot-password"),
        ("/reset-password/invalid", "auth/reset-password"),
    ] {
        app.get(path).await.assert_ok().assert_inertia().component(page);
    }
}

#[laravel::test(app = create)]
async fn signed_in_users_are_redirected_away_from_guest_routes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    for path in ["/login", "/register", "/forgot-password", "/reset-password/invalid"] {
        app.get(path).acting_as(&user).await.assert_redirect_to("/app");
    }
    for path in ["/login", "/register", "/forgot-password", "/reset-password"] {
        app.post(path).acting_as(&user).await.assert_redirect_to("/app");
    }

    Ok(())
}

#[laravel::test(app = create)]
async fn registration_starts_a_session_and_logout_ends_it(app: Application) {
    let registration = app
        .post("/register")
        .form([
            ("name", "Ana Silva"),
            ("is_admin", "true"),
            ("email", "Ana@Example.com"),
            ("password", "private-example"),
            ("password_confirmation", "private-example"),
        ])
        .await;
    registration
        .assert_redirect_to("/app/teams/create")
        .assert_authenticated();

    app.get("/app/teams/create")
        .with_cookies_from(&registration)
        .await
        .assert_ok()
        .assert_see(r#""clearHistory":true"#)
        .assert_inertia()
        .component("teams/create")
        .has_count("account.teams", 0)
        .equals("account.currentTeam", None::<u64>)
        .equals("account.name", "Ana Silva")
        .equals("account.canAdmin", false)
        .equals("account.email", "ana@example.com");

    let logout = app.post("/app/logout").with_cookies_from(&registration).await;
    logout.assert_redirect_to("/login").assert_guest();
    app.get("/login")
        .with_cookies_from(&logout)
        .await
        .assert_see(r#""clearHistory":true"#);
    app.get("/app")
        .with_cookies_from(&logout)
        .await
        .assert_redirect_to("/login");
    app.post("/login")
        .form([("email", "ANA@example.com"), ("password", "private-example")])
        .await
        .assert_redirect_to("/app")
        .assert_authenticated();
}

#[laravel::test(app = create)]
async fn logout_only_accepts_authenticated_posts_under_app(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/app/logout").await.assert_redirect_to("/login");
    app.post("/logout").acting_as(&user).await.assert_not_found();
    app.get("/app/logout")
        .acting_as(&user)
        .await
        .assert_method_not_allowed();

    Ok(())
}

#[laravel::test(app = create)]
async fn registration_rejects_duplicate_email_and_unconfirmed_passwords(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/register")
        .form([
            ("name", ""),
            ("email", &user.email.to_uppercase()),
            ("password", "private-example"),
            ("password_confirmation", "different"),
        ])
        .await
        .assert_invalid(&["name", "email", "password"])
        .assert_guest();

    Ok(())
}

#[laravel::test(app = create)]
async fn incorrect_credentials_do_not_start_a_session(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "wrong")])
        .await
        .assert_invalid_messages(&[("email", "E-mail ou senha incorretos.")])
        .assert_session_missing_input("password")
        .assert_guest();

    Ok(())
}

#[laravel::test(app = create)]
async fn login_limits_failed_attempts_per_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    for _ in 0..5 {
        app.post("/login")
            .form([("email", user.email.as_str()), ("password", "wrong")])
            .await
            .assert_invalid(&["email"]);
    }

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_invalid_messages(&[("email", "Muitas tentativas de login")])
        .assert_guest();

    Ok(())
}

#[laravel::test(app = create)]
async fn recovery_does_not_disclose_registered_addresses(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;

    app.post("/forgot-password")
        .form([("email", "invalid")])
        .await
        .assert_invalid(&["email"]);

    for email in ["unknown@example.com", user.email.as_str(), user.email.as_str()] {
        app.post("/forgot-password")
            .form([("email", email)])
            .await
            .assert_redirect_to("/forgot-password")
            .assert_session_has(
                "status",
                "Se houver uma conta com esse e-mail, você receberá um link para criar uma nova senha.",
            );
    }
    mail.assert_queued_times::<ResetPasswordEmail>(1);
    mail.assert_queued_to::<ResetPasswordEmail>(&user);
    mail.assert_queued_where::<ResetPasswordEmail>(|email| {
        email
            .html()
            .is_some_and(|html| html.contains("Redefinir senha") && html.contains(&email.mailable().url))
    });

    Ok(())
}

#[laravel::test(app = create)]
async fn changing_the_password_revokes_sessions_and_consumes_the_link(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;
    let email = user.email.as_str();
    let session = app
        .post("/login")
        .form([("email", email), ("password", "password")])
        .await;
    session.assert_authenticated_as(&user);

    app.post("/forgot-password")
        .form([("email", email)])
        .await
        .assert_redirect();
    let emails = mail.queued::<ResetPasswordEmail>();
    let token = emails[0].mailable().token.as_str();
    let path = emails[0].mailable().url.as_str();
    app.get(path)
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/reset-password")
        .equals("link.email", email)
        .equals("link.token", token);

    let fields = [
        ("email", email),
        ("token", token),
        ("password", "new-password"),
        ("password_confirmation", "new-password"),
    ];
    let mut invalid = fields;
    invalid[3].1 = "different";
    app.post("/reset-password")
        .form(invalid)
        .await
        .assert_invalid(&["password"]);
    app.post("/reset-password")
        .form(fields)
        .await
        .assert_redirect_to("/login")
        .assert_guest();
    app.get("/app")
        .with_cookies_from(&session)
        .await
        .assert_redirect_to("/login");
    app.get(path).await.assert_inertia().equals("link", None::<String>);
    app.post("/reset-password")
        .form(fields)
        .await
        .assert_invalid(&["email"]);
    app.post("/login")
        .form([("email", email), ("password", "password")])
        .await
        .assert_guest();
    app.post("/login")
        .form([("email", email), ("password", "new-password")])
        .await
        .assert_redirect_to("/app")
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test(app = create)]
async fn closed_registration_blocks_the_form_and_direct_submissions(app: Application) {
    feature::fake(accounts::flags::registration, false);

    for path in ["/", "/login"] {
        app.get(path)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("flags.registrationEnabled", false)
            .missing("flags.compactDashboard");
    }
    app.get("/forgot-password")
        .await
        .assert_ok()
        .assert_inertia()
        .missing("flags");
    app.get("/register").await.assert_not_found();
    app.post("/register").await.assert_not_found();
    app.post("/register")
        .form([
            ("name", "Ana Silva"),
            ("email", "ana@example.com"),
            ("password", "private-example"),
            ("password_confirmation", "private-example"),
        ])
        .await
        .assert_not_found()
        .assert_guest();
    app.assert_database_count("users", 0).await;
}

#[laravel::test(app = create)]
async fn closing_registration_keeps_existing_accounts_accessible(app: Application) -> laravel::Result<()> {
    feature::fake(accounts::flags::registration, false);
    let mail = mail::fake();
    let user = User::factory().create().await?;

    let session = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    session.assert_authenticated_as(&user);
    app.post("/app/logout")
        .with_cookies_from(&session)
        .await
        .assert_redirect_to("/login")
        .assert_guest();

    app.post("/forgot-password")
        .form([("email", user.email.as_str())])
        .await
        .assert_redirect_to("/forgot-password");
    mail.assert_queued_to::<ResetPasswordEmail>(&user);

    Ok(())
}

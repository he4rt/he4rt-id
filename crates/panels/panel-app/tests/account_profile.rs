mod common;

use accounts::User;
use common::create;
use laravel::testing::prelude::*;
use teams::Team;

const PROFILE: &str = "/app/account/profile";
const SECURITY: &str = "/app/account/security";

#[laravel::test(app = create)]
async fn only_members_can_view_or_change_account_settings(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    for (path, component) in [(PROFILE, "profile/edit"), (SECURITY, "profile/security")] {
        app.get(path).await.assert_redirect_to("/login");
        app.put(path).await.assert_redirect_to("/login");
        app.get(path)
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_inertia()
            .component(component)
            .equals("account.email", &user.email)
            .equals("account.canAdmin", false)
            .equals("account.currentTeam", None::<u64>)
            .has_count("account.teams", 0)
            .missing("account.password")
            .missing("account.rememberToken");
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn login_returns_to_the_requested_settings_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let guest = app.get(PROFILE).await;
    guest.assert_redirect_to("/login");
    app.post("/login")
        .with_cookies_from(&guest)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to(PROFILE);
    Ok(())
}

#[laravel::test(app = create)]
async fn profile_changes_apply_only_to_the_signed_in_user(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    app.put(PROFILE)
        .acting_as(&user)
        .form([
            ("id", other.id.to_string().as_str()),
            ("is_admin", "true"),
            ("name", "Ana"),
            ("email", "Ana@Example.org"),
            ("current_password", "password"),
        ])
        .await
        .assert_redirect_to(PROFILE);
    let updated = User::find_or_fail(user.id).await?;
    assert_eq!(updated.name, "Ana");
    assert_eq!(updated.email, "ana@example.org");
    assert!(!updated.is_admin);
    assert_eq!(User::find_or_fail(other.id).await?.email, other.email);
    Ok(())
}

#[laravel::test(app = create)]
async fn the_current_email_is_valid_when_editing_a_name(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.put(PROFILE)
        .acting_as(&user)
        .form([
            ("name", "Ana"),
            ("email", user.email.as_str()),
            ("current_password", "password"),
        ])
        .await
        .assert_redirect_to(PROFILE);
    let updated = User::find_or_fail(user.id).await?;
    assert_eq!(updated.name, "Ana");
    Ok(())
}

#[laravel::test(app = create)]
async fn invalid_changes_leave_the_profile_untouched(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    app.put(PROFILE)
        .acting_as(&user)
        .form([
            ("name", ""),
            ("email", &other.email.to_uppercase()),
            ("current_password", "wrong"),
        ])
        .await
        .assert_invalid(&["name", "email", "current_password"])
        .assert_session_missing_input("current_password");
    assert_eq!(User::find_or_fail(user.id).await?.email, user.email);
    Ok(())
}

#[laravel::test(app = create)]
async fn password_changes_require_the_current_password_and_confirmation(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.put(SECURITY)
        .acting_as(&user)
        .form([
            ("current_password", "wrong"),
            ("password", "new-password"),
            ("password_confirmation", "different"),
        ])
        .await
        .assert_invalid(&["current_password", "password"])
        .assert_session_missing_input("current_password")
        .assert_session_missing_input("password");
    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_authenticated_as(&user);
    Ok(())
}

#[laravel::test(app = create)]
async fn changing_a_password_preserves_only_the_current_session(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    Team::factory().for_(Team::owner, &user).create().await?;
    let credentials = [("email", user.email.as_str()), ("password", "password")];
    let other = app.post("/login").form(credentials).await;
    let current = app.post("/login").form(credentials).await;
    let updated = app
        .put(SECURITY)
        .with_cookies_from(&current)
        .form([
            ("current_password", "password"),
            ("password", "new-password"),
            ("password_confirmation", "new-password"),
        ])
        .await;
    updated.assert_redirect_to(SECURITY);
    app.get("/app").with_cookies_from(&updated).await.assert_ok();
    app.get("/app")
        .with_cookies_from(&other)
        .await
        .assert_redirect_to("/login");
    app.post("/login").form(credentials).await.assert_guest();
    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "new-password")])
        .await
        .assert_authenticated_as(&user);
    Ok(())
}

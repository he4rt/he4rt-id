#[path = "common/identity.rs"]
mod common;

use accounts::User;
use common::{create, sign_in};
use laravel::auth::VerificationEmail;
use laravel::mail::{self, MailFake};
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;

const PROFILE: &str = "/app/account/profile";
const SEND: &str = "/app/verify-email";

async fn request_link(app: &Application, mail: &MailFake, browser: &TestResponse) -> String {
    app.post(SEND)
        .with_cookies_from(browser)
        .await
        .assert_redirect_to(PROFILE);
    mail.queued::<VerificationEmail>()
        .last()
        .unwrap()
        .mailable()
        .url
        .clone()
}

async fn is_verified(user: &User) -> laravel::Result<bool> {
    Ok(User::find_or_fail(user.id).await?.email_verified_at.is_some())
}

#[laravel::test(app = create)]
async fn a_member_confirms_the_address_with_the_link_they_receive(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().unverified().create().await?;
    let browser = sign_in(&app, &user).await;
    app.get(PROFILE)
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .equals("account.emailVerified", false);

    let link = request_link(&app, &mail, &browser).await;
    mail.assert_queued_to::<VerificationEmail>(&user);
    app.get(&link).await.assert_redirect_to("/login");
    let stranger = User::factory().unverified().create().await?;
    let other = sign_in(&app, &stranger).await;
    app.get(&link).with_cookies_from(&other).await.assert_redirect_to(SEND);
    assert!(!is_verified(&user).await? && !is_verified(&stranger).await?);

    app.get(&link)
        .with_cookies_from(&browser)
        .await
        .assert_redirect_to(SEND);
    assert!(is_verified(&user).await?);
    app.get(SEND)
        .with_cookies_from(&browser)
        .await
        .assert_redirect_to(PROFILE);
    app.post(SEND).with_cookies_from(&browser).await.assert_redirect();
    mail.assert_queued_times::<VerificationEmail>(1);
    Ok(())
}

#[laravel::test(app = create)]
async fn a_link_proves_only_the_address_and_the_hour_it_was_sent_for(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().unverified().create().await?;
    let browser = sign_in(&app, &user).await;
    let old_address = request_link(&app, &mail, &browser).await;
    let user = accounts::actions::update_profile(user, "Ana".into(), "ana@example.org".into()).await?;
    let expired = request_link(&app, &mail, &browser).await;

    app.get(&old_address)
        .with_cookies_from(&browser)
        .await
        .assert_redirect_to(SEND);
    assert!(!is_verified(&user).await?);
    app.get(expired.replace("signature=", "signature=0"))
        .with_cookies_from(&browser)
        .await
        .assert_redirect_to(SEND);
    app.travel(61.minutes());
    app.get(&expired)
        .with_cookies_from(&browser)
        .await
        .assert_redirect_to(SEND);
    assert!(!is_verified(&user).await?);
    Ok(())
}

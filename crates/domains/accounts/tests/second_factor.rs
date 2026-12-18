use accounts::{User, second_factor};
use laravel::db::{self, col, values};
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use totp_rs::TOTP;

#[laravel::test]
async fn setup_only_stores_an_encrypted_secret_after_a_valid_code(app: Application) -> laravel::Result<()> {
    app.freeze_second();
    let user = User::factory().create().await?;
    let (secret, uri) = second_factor::setup(&user)?;
    let key = TOTP::from_url(&uri)?;
    assert_eq!(key.account_name, user.email);
    assert_eq!(key.get_secret_base32(), secret);
    assert_eq!(key.issuer.as_deref(), Some(laravel::config().app.name.as_str()));
    let code = key.generate(laravel::now().timestamp().as_second() as u64);

    assert!(!second_factor::verify(user.id, None, &code).await?);
    assert!(!second_factor::verify(user.id, Some(&secret), "12ABC3").await?);
    assert!(!second_factor::totp_enrolled(user.id).await?);
    assert!(second_factor::verify(user.id, Some(&secret), &code).await?);
    assert!(second_factor::totp_enrolled(user.id).await?);
    assert!(!second_factor::verify(user.id, None, &code).await?);

    let encrypted: String = db::table("authenticators")
        .filter(col("user_id").eq(user.id))
        .value("secret")
        .await?
        .unwrap();
    assert!(!encrypted.contains(&secret));
    let stored: (u64, String) = laravel::crypt::decrypt(&encrypted)?;
    assert_eq!(stored, (user.id, secret));
    Ok(())
}

#[laravel::test]
async fn codes_allow_one_interval_of_skew_and_are_consumed_in_order(app: Application) -> laravel::Result<()> {
    let time: Timestamp = "2026-12-18T12:00:00Z".parse()?;
    app.travel_to(time);
    let now = time.as_second() as u64;
    let user = User::factory().create().await?;
    let key = TOTP::from_url("otpauth://totp/example?secret=ABCDEFGHIJKLMNOPQRSTUVWX234567AB")?;
    let secret = key.get_secret_base32();

    assert!(!second_factor::verify(user.id, Some(&secret), &key.generate(now - 60)).await?);
    assert!(second_factor::verify(user.id, Some(&secret), &key.generate(now - 30)).await?);
    let id = second_factor::totp_id(user.id).await?.unwrap();
    assert!(!second_factor::verify(user.id, None, &key.generate(now + 60)).await?);
    assert!(second_factor::verify(user.id, None, &key.generate(now)).await?);
    assert!(!second_factor::verify(user.id, None, &key.generate(now)).await?);
    assert!(second_factor::verify(user.id, None, &key.generate(now + 30)).await?);
    assert!(!second_factor::verify(user.id, None, &key.generate(now)).await?);

    app.travel(30.seconds());
    assert!(!second_factor::verify(user.id, None, &key.generate(now + 30)).await?);
    assert!(second_factor::verify(user.id, None, &key.generate(now + 60)).await?);
    assert_eq!(second_factor::totp_id(user.id).await?, Some(id));
    Ok(())
}

#[laravel::test]
async fn enrollment_cannot_replace_or_transfer_an_authenticator(app: Application) -> laravel::Result<()> {
    app.freeze_second();
    let now = laravel::now().timestamp().as_second() as u64;
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let (secret, uri) = second_factor::setup(&user)?;
    let key = TOTP::from_url(uri)?;
    assert!(second_factor::verify(user.id, Some(&secret), &key.generate(now)).await?);

    let (replacement, uri) = second_factor::setup(&user)?;
    let code = TOTP::from_url(uri)?.generate(now);
    assert!(!second_factor::verify(user.id, Some(&replacement), &code).await?);

    db::table("authenticators")
        .filter(col("user_id").eq(user.id))
        .update(values! { user_id: other.id })
        .await?;
    assert!(!second_factor::verify(other.id, None, &key.generate(now + 30)).await?);
    User::destroy([other.id]).await?;
    assert!(!second_factor::totp_enrolled(other.id).await?);
    Ok(())
}

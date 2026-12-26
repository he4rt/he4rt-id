use std::collections::HashSet;

use accounts::{Factor, User, actions::remove_factor, recovery_codes, second_factor};
use laravel::db::{self, values};
use laravel::testing::prelude::*;

#[laravel::test]
async fn each_code_works_once_for_its_own_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let codes = recovery_codes::issue(user.id).await?;
    recovery_codes::issue(other.id).await?;
    assert_eq!(codes.iter().collect::<HashSet<_>>().len(), 10);
    app.assert_database_count("recovery_codes", 20).await;

    assert!(!recovery_codes::redeem(other.id, &codes[0]).await?);
    assert!(!recovery_codes::redeem(user.id, "").await?);
    assert!(recovery_codes::redeem(user.id, &codes[0]).await?);
    assert!(!recovery_codes::redeem(user.id, &codes[0]).await?);
    // People type codes without the separators and in capitals.
    let typed = format!(" {} ", codes[1].replace('-', " ").to_uppercase());
    assert!(recovery_codes::redeem(user.id, &typed).await?);
    assert_eq!(recovery_codes::remaining(user.id).await?, 8);
    assert_eq!(recovery_codes::remaining(other.id).await?, 10);
    Ok(())
}

#[laravel::test]
async fn new_codes_replace_the_previous_ones(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let old = recovery_codes::issue(user.id).await?;
    let new = recovery_codes::issue(user.id).await?;
    assert_eq!(recovery_codes::remaining(user.id).await?, 10);
    assert!(!recovery_codes::redeem(user.id, &old[0]).await?);
    assert!(recovery_codes::redeem(user.id, &new[0]).await?);
    Ok(())
}

#[laravel::test]
async fn recovery_codes_end_with_the_last_factor(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    for account in [&user, &other] {
        db::table("authenticators")
            .insert(values! { user_id: account.id, secret: "", last_used_step: 0, created_at: laravel::now() })
            .await?;
        recovery_codes::issue(account.id).await?;
    }
    db::table("passkeys")
        .insert(values! {
            user_id: user.id,
            user_handle: "handle",
            credential_id: vec![1u8],
            credential: "",
            created_at: laravel::now(),
        })
        .await?;

    assert!(remove_factor(&user, Factor::Passkey).await?);
    assert!(second_factor::totp_enrolled(user.id).await?);
    assert_eq!(recovery_codes::remaining(user.id).await?, 10);
    assert!(!remove_factor(&user, Factor::Authenticator).await?);
    assert_eq!(recovery_codes::remaining(user.id).await?, 0);
    assert!(second_factor::totp_enrolled(other.id).await?);
    assert_eq!(recovery_codes::remaining(other.id).await?, 10);
    Ok(())
}

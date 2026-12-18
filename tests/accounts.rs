use app::domains::accounts::{User, actions};
use laravel::testing::prelude::*;

#[laravel::test]
async fn verification_belongs_to_the_original_address(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let email = user.email.clone();
    let renamed = actions::update_profile(user, "Ana".into(), email).await?;
    assert!(renamed.email_verified_at.is_some());

    let changed = actions::update_profile(renamed, "Ana".into(), "updated@example.org".into()).await?;
    app.assert_model_exists(&changed).await;
    assert!(changed.email_verified_at.is_none());
    Ok(())
}

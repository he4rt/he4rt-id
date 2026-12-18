use accounts::{User, flags, passkeys};
use laravel::{feature, testing::prelude::*};
use serde_json::{Value, json};
use webauthn_authenticator_rs::{
    prelude::{Url, WebauthnAuthenticator},
    softpasskey::SoftPasskey,
};

const ORIGIN: &str = "https://app.example.org";

fn create() -> Application {
    app::testing::configure().with_envs([("APP_URL", ORIGIN)]).create()
}

fn respond(key: &mut SoftPasskey, challenge: &passkeys::Challenge, origin: &str) -> laravel::Result<Value> {
    let options = json!({ "publicKey": challenge.options });
    let origin = Url::parse(origin)?;
    Ok(if challenge.registration {
        serde_json::to_value(key.do_registration(origin, serde_json::from_value(options)?)?)?
    } else {
        serde_json::to_value(key.do_authentication(origin, serde_json::from_value(options)?)?)?
    })
}

#[laravel::test(app = create)]
async fn passkeys_work_with_or_without_mandatory_two_factor(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut key = SoftPasskey::new(true);
    assert!(!feature::active(flags::two_factor).await?);
    assert!(!passkeys::enrolled(user.id).await?);

    let registration = passkeys::start(&user).await?;
    assert!(registration.registration);
    assert_eq!(registration.options["rp"]["id"], "app.example.org");
    assert_eq!(
        registration.options["authenticatorSelection"]["userVerification"],
        "required"
    );
    let credential = respond(&mut key, &registration, ORIGIN)?;
    let state = serde_json::from_value(serde_json::to_value(registration.state)?)?;
    assert!(passkeys::finish(&user, state, credential).await?);
    let handle = passkeys::credential_id(user.id).await?.unwrap();

    for required in [false, true] {
        feature::fake(flags::two_factor, required);
        let auth = passkeys::start(&user).await?;
        assert!(!auth.registration);
        assert_eq!(auth.options["userVerification"], "required");
        let credential = respond(&mut key, &auth, ORIGIN)?;
        let stored = serde_json::to_value(auth.state)?;
        assert!(passkeys::finish(&user, serde_json::from_value(stored.clone())?, credential.clone()).await?);
        assert!(!passkeys::finish(&user, serde_json::from_value(stored)?, credential).await?);
        assert_eq!(passkeys::credential_id(user.id).await?.unwrap(), handle);
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn overlapping_registrations_cannot_replace_the_first_key(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut key = SoftPasskey::new(true);
    let first = passkeys::start(&user).await?;
    let second = passkeys::start(&user).await?;

    let response = respond(&mut key, &first, ORIGIN)?;
    assert!(passkeys::finish(&user, first.state, response).await?);
    let response = respond(&mut SoftPasskey::new(true), &second, ORIGIN)?;
    assert!(!passkeys::finish(&user, second.state, response).await?);

    let auth = passkeys::start(&user).await?;
    let response = respond(&mut key, &auth, ORIGIN)?;
    assert!(passkeys::finish(&user, auth.state, response).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn a_registration_requires_the_expected_origin_user_and_verification(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let mut key = SoftPasskey::new(true);

    let challenge = passkeys::start(&user).await?;
    let response = respond(&mut key, &challenge, "https://app.example.org:9000")?;
    assert!(!passkeys::finish(&user, challenge.state, response).await?);

    let challenge = passkeys::start(&user).await?;
    let response = respond(&mut key, &challenge, ORIGIN)?;
    assert!(!passkeys::finish(&other, challenge.state, response).await?);

    let mut challenge = passkeys::start(&user).await?;
    challenge.options["authenticatorSelection"]["userVerification"] = json!("discouraged");
    let response = respond(&mut SoftPasskey::new(false), &challenge, ORIGIN)?;
    assert!(!passkeys::finish(&user, challenge.state, response).await?);
    assert!(!passkeys::enrolled(user.id).await?);
    assert!(!passkeys::enrolled(other.id).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn an_assertion_must_match_the_account_and_the_current_challenge(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let mut key = SoftPasskey::new(true);
    let challenge = passkeys::start(&user).await?;
    let response = respond(&mut key, &challenge, ORIGIN)?;
    assert!(passkeys::finish(&user, challenge.state, response).await?);

    let auth = passkeys::start(&user).await?;
    let response = respond(&mut key, &auth, ORIGIN)?;
    let unrelated = passkeys::start(&user).await?;
    assert!(!passkeys::finish(&user, unrelated.state, response.clone()).await?);
    assert!(!passkeys::finish(&other, auth.state, response).await?);

    let auth = passkeys::start(&user).await?;
    let mut response = respond(&mut key, &auth, ORIGIN)?;
    response["response"]["userHandle"] = json!("AQID");
    assert!(!passkeys::finish(&user, auth.state, response).await?);

    let auth = passkeys::start(&user).await?;
    assert!(!passkeys::finish(&user, auth.state, json!({})).await?);

    let mut auth = passkeys::start(&user).await?;
    auth.options["userVerification"] = json!("discouraged");
    let response = respond(&mut key, &auth, ORIGIN)?;
    assert!(!passkeys::finish(&user, auth.state, response).await?);
    Ok(())
}

#[laravel::test(app = create)]
async fn deleting_the_account_invalidates_outstanding_assertions(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut key = SoftPasskey::new(true);
    let challenge = passkeys::start(&user).await?;
    let response = respond(&mut key, &challenge, ORIGIN)?;
    assert!(passkeys::finish(&user, challenge.state, response).await?);

    let auth = passkeys::start(&user).await?;
    let response = respond(&mut key, &auth, ORIGIN)?;
    User::destroy([user.id]).await?;
    assert!(!passkeys::enrolled(user.id).await?);
    assert!(!passkeys::finish(&user, auth.state, response).await?);
    Ok(())
}

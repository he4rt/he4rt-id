#[path = "common/identity.rs"]
mod common;

use accounts::User;
use base64::prelude::{BASE64_STANDARD, BASE64_URL_SAFE_NO_PAD, Engine};
use common::{ISSUER, sign_in};
use identity::{Client, Credentials, Decision, NewClient, actions};
use jsonwebtoken::jwk::JwkSet;
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

const CALLBACK: &str = "https://clube.example/retorno";
const VERIFIER: &str = "verifier-verifier-verifier-verifier-verifier";

struct Club {
    owner: User,
    admin: User,
    credentials: Credentials,
}

impl Club {
    async fn register() -> laravel::Result<Self> {
        Self::register_in("production").await
    }

    async fn register_in(environment: &str) -> laravel::Result<Self> {
        let owner = User::factory().create().await?;
        let admin = User::factory().admin().create().await?;
        let (_, credentials) = actions::register_client(
            &owner,
            NewClient {
                profile: Default::default(),
                project: Some("Clube".into()),
                name: "Clube do livro".into(),
                environment: environment.into(),
                callback: CALLBACK.into(),
            },
        )
        .await?;
        Ok(Self {
            owner,
            admin,
            credentials,
        })
    }

    async fn client(&self) -> laravel::Result<Client> {
        Client::query()
            .filter(Client::client_id.eq(&self.credentials.client_id))
            .first_or_fail()
            .await
    }

    async fn approved() -> laravel::Result<Self> {
        let club = Self::register().await?;
        assert!(actions::review_client(&club.admin, &club.client().await?, Decision::Approve).await?);
        Ok(club)
    }

    fn authorize_url(&self) -> String {
        self.authorize_url_for("openid")
    }

    fn authorize_url_for(&self, scope: &str) -> String {
        let mut url = url::Url::parse(ISSUER).unwrap().join("/authorize").unwrap();
        url.query_pairs_mut()
            .append_pair("client_id", &self.credentials.client_id)
            .append_pair("redirect_uri", CALLBACK)
            .append_pair("response_type", "code")
            .append_pair("scope", scope)
            .append_pair("state", "the-state")
            .append_pair("nonce", "the-nonce")
            .append_pair("code_challenge_method", "S256")
            .append_pair(
                "code_challenge",
                &BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(VERIFIER)),
            );
        format!("{}?{}", url.path(), url.query().unwrap())
    }

    /// Sign in to the club and return the code its callback receives.
    async fn code(&self, app: &Application, member: &TestResponse) -> String {
        self.code_for(app, member, "openid").await
    }

    async fn code_for(&self, app: &Application, member: &TestResponse, scope: &str) -> String {
        let answer = app.get(self.authorize_url_for(scope)).with_cookies_from(member).await;
        if answer.status() == 303 {
            return code(answer.header("location").unwrap());
        }
        let page = answer.assert_inertia();
        page.component("consent/show").equals("destination", "clube.example");
        let allowed = app
            .post("/app/account/consent")
            .with_cookies_from(&answer)
            .header("X-Inertia", "true")
            .json(json!({"tx": page.prop("tx").unwrap(), "choice": "allow"}))
            .await;
        code(allowed.header("x-inertia-location").unwrap())
    }

    async fn exchange(&self, app: &Application, code: &str, verifier: &str, secret: &str) -> TestResponse {
        let basic = BASE64_STANDARD.encode(format!("{}:{secret}", self.credentials.client_id));
        app.post("/token")
            .header("authorization", format!("Basic {basic}"))
            .form([
                ("grant_type", "authorization_code"),
                ("code", code),
                ("redirect_uri", CALLBACK),
                ("code_verifier", verifier),
            ])
            .await
    }

    async fn tokens(&self, app: &Application, member: &TestResponse) -> Value {
        self.tokens_for(app, member, "openid").await
    }

    async fn tokens_for(&self, app: &Application, member: &TestResponse, scope: &str) -> Value {
        let code = self.code_for(app, member, scope).await;
        let answer = self.exchange(app, &code, VERIFIER, &self.credentials.secret).await;
        answer.assert_ok();
        answer.json()
    }
}

fn code(location: &str) -> String {
    let url = url::Url::parse(location).unwrap();
    assert!(location.starts_with(CALLBACK), "{location}");
    let value = |name: &str| url.query_pairs().find(|(key, _)| key == name).unwrap().1.into_owned();
    assert_eq!(value("state"), "the-state");
    value("code")
}

fn access(tokens: &Value) -> &str {
    tokens["access_token"].as_str().unwrap()
}

/// Verify an ID token as an application does: with the published keys only.
async fn verified_claims(app: &Application, tokens: &Value, client_id: &str) -> Value {
    let token = tokens["id_token"].as_str().unwrap();
    let keys: JwkSet = serde_json::from_value(app.get("/jwks.json").await.json()).unwrap();
    let key = keys.find(&decode_header(token).unwrap().kid.unwrap()).unwrap();
    let mut policy = Validation::new(Algorithm::RS256);
    policy.set_issuer(&[ISSUER]);
    policy.set_audience(&[client_id]);
    decode::<Value>(token, &DecodingKey::from_jwk(key).unwrap(), &policy)
        .unwrap()
        .claims
}

#[laravel::test(app = common::create)]
async fn discovery_describes_only_what_the_issuer_accepts(app: Application) {
    app.get("/.well-known/openid-configuration")
        .await
        .assert_json_path("issuer", ISSUER)
        .assert_json_path("authorization_endpoint", format!("{ISSUER}/authorize"))
        .assert_json_path("token_endpoint", format!("{ISSUER}/token"))
        .assert_json_path("userinfo_endpoint", format!("{ISSUER}/userinfo"))
        .assert_json_path("jwks_uri", format!("{ISSUER}/jwks.json"))
        .assert_json_path("scopes_supported", ["openid", "profile", "email"])
        .assert_json_path(
            "claims_supported",
            [
                "sub",
                "iss",
                "aud",
                "exp",
                "iat",
                "name",
                "email",
                "email_verified",
                "nonce",
                "auth_time",
            ],
        )
        .assert_json_path("response_types_supported", ["code"])
        .assert_json_path("grant_types_supported", ["authorization_code"])
        .assert_json_path("code_challenge_methods_supported", ["S256"])
        .assert_json_path("token_endpoint_auth_methods_supported", ["client_secret_basic"]);
    let keys = app.get("/jwks.json").await.json();
    assert_eq!(keys["keys"].as_array().unwrap().len(), 1);
    assert!(keys["keys"][0].get("d").is_none(), "the private key must stay private");
}

#[laravel::test(app = common::create)]
async fn a_test_application_signs_in_without_review_and_warns_the_member(app: Application) -> laravel::Result<()> {
    let member = User::factory().create().await?;
    let browser = sign_in(&app, &member).await;
    let sandbox = Club::register_in("sandbox").await?;
    app.get(sandbox.authorize_url())
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("sandbox", true);
    assert!(sandbox.tokens(&app, &browser).await["access_token"].is_string());

    let unreviewed = Club::register().await?;
    app.get(unreviewed.authorize_url())
        .with_cookies_from(&browser)
        .await
        .assert_status(400);
    assert!(actions::review_client(&unreviewed.admin, &unreviewed.client().await?, Decision::Approve).await?);
    app.get(unreviewed.authorize_url())
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .equals("sandbox", false);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn an_application_receives_the_subject_once_per_code(app: Application) -> laravel::Result<()> {
    let club = Club::approved().await?;
    let secret = club.credentials.secret.clone();
    let member = User::factory().create().await?;
    let browser = sign_in(&app, &member).await;

    let code = club.code(&app, &browser).await;
    club.exchange(&app, &code, VERIFIER, &"0".repeat(64))
        .await
        .assert_unauthorized()
        .assert_json_path("error", "invalid_client");
    let answer = club.exchange(&app, &code, VERIFIER, &secret).await;
    answer
        .assert_ok()
        .assert_header("cache-control", "no-store")
        .assert_json_path("token_type", "Bearer")
        .assert_json_path("expires_in", 300)
        .assert_json_missing_path("refresh_token");
    let tokens = answer.json();
    club.exchange(&app, &code, VERIFIER, &secret)
        .await
        .assert_status(400)
        .assert_json_path("error", "invalid_grant");

    let claims = verified_claims(&app, &tokens, &club.credentials.client_id).await;
    assert_eq!(claims["nonce"], "the-nonce");
    assert!(claims["auth_time"].is_i64());
    for private in ["email", "name", "roles", "preferred_username"] {
        assert!(claims.get(private).is_none(), "{private}");
    }
    app.get("/userinfo")
        .token(access(&tokens))
        .await
        .assert_ok()
        .assert_exact_json(json!({"sub": claims["sub"]}));
    // An ID token identifies a person to one application. It never opens the API.
    app.get("/userinfo")
        .token(tokens["id_token"].as_str().unwrap())
        .await
        .assert_unauthorized();

    // The grant persists, so the next sign-in has no consent page. A wrong verifier spends the code.
    let code = club.code(&app, &browser).await;
    for verifier in ["x".repeat(43).as_str(), VERIFIER] {
        club.exchange(&app, &code, verifier, &secret)
            .await
            .assert_status(400)
            .assert_json_path("error", "invalid_grant");
    }
    let code = club.code(&app, &browser).await;
    app.travel(61.seconds());
    club.exchange(&app, &code, VERIFIER, &secret).await.assert_status(400);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn a_member_decides_when_an_application_receives_their_name(app: Application) -> laravel::Result<()> {
    let club = Club::approved().await?;
    let member = User::factory().create().await?;
    let browser = sign_in(&app, &member).await;
    let minimal = club.tokens(&app, &browser).await;

    // The earlier consent covers only the identifier, so asking for more asks again.
    let silent = format!("{}&prompt=none", club.authorize_url_for("openid profile"));
    let refused = app.get(silent).with_cookies_from(&browser).await;
    assert!(refused.header("location").unwrap().contains("error=consent_required"));
    app.get(club.authorize_url_for("openid profile"))
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("shared.name", &member.name);

    let named = club.tokens_for(&app, &browser, "openid profile").await;
    assert_eq!(named["scope"], "openid profile");
    let claims = verified_claims(&app, &named, &club.credentials.client_id).await;
    assert!(
        !claims.to_string().contains(&member.name),
        "tokens carry only the subject"
    );
    app.get("/userinfo")
        .token(access(&named))
        .await
        .assert_exact_json(json!({"sub": claims["sub"], "name": &member.name}));
    app.get("/userinfo")
        .token(access(&minimal))
        .await
        .assert_exact_json(json!({"sub": claims["sub"]}));

    // Both requests are now allowed, and each one receives only what it asked for.
    for (scope, shares_name) in [("openid", false), ("openid profile", true)] {
        let answer = app.get(club.authorize_url_for(scope)).with_cookies_from(&browser).await;
        assert_eq!(answer.status(), 303, "{scope}");
        let tokens = club.tokens_for(&app, &browser, scope).await;
        let identity = app.get("/userinfo").token(access(&tokens)).await.json();
        assert_eq!(identity.get("name").is_some(), shares_name, "{scope}");
    }
    app.get("/app")
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .equals("grants.0.sharesName", true);

    let grant = identity::queries::connections(&member).await?.remove(0);
    assert!(actions::revoke_access(&member, &grant.client_id, &grant.generation).await?);
    app.get(club.authorize_url())
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("shared.name", None::<String>);
    club.tokens(&app, &browser).await;
    let restarted = identity::queries::connections(&member).await?.remove(0);
    assert!(
        !restarted.shared().profile,
        "a new consent starts from what the application asks"
    );
    Ok(())
}

const WITH_EMAIL: &str = "openid email";

async fn identity_of(app: &Application, tokens: &Value) -> Value {
    app.get("/userinfo").token(access(tokens)).await.json()
}

#[laravel::test(app = common::create)]
async fn a_confirmed_address_reaches_an_application_only_through_userinfo(app: Application) -> laravel::Result<()> {
    let club = Club::approved().await?;
    let member = User::factory().create().await?;
    let browser = sign_in(&app, &member).await;
    app.get(club.authorize_url_for(WITH_EMAIL))
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("shared.email", &member.email)
        .equals("shared.name", None::<String>);
    let tokens = club.tokens_for(&app, &browser, WITH_EMAIL).await;
    let claims = verified_claims(&app, &tokens, &club.credentials.client_id).await;
    assert!(
        !claims.to_string().contains(&member.email),
        "tokens carry only the subject"
    );
    assert_eq!(
        identity_of(&app, &tokens).await,
        json!({"sub": claims["sub"], "email": &member.email, "email_verified": true})
    );

    // A new address is private until it is confirmed, and the member still signs in.
    accounts::actions::update_profile(member, "Ana".into(), "ana@example.org".into()).await?;
    assert_eq!(identity_of(&app, &tokens).await, json!({"sub": claims["sub"]}));
    let answer = app
        .get(club.authorize_url_for(WITH_EMAIL))
        .with_cookies_from(&browser)
        .await;
    assert_eq!(answer.status(), 303);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn an_unconfirmed_address_is_confirmed_before_the_member_can_share_it(app: Application) -> laravel::Result<()> {
    let mail = laravel::mail::fake();
    let club = Club::approved().await?;
    let member = User::factory().unverified().create().await?;
    let browser = sign_in(&app, &member).await;
    club.tokens(&app, &browser).await;

    let page = app
        .get(club.authorize_url_for(WITH_EMAIL))
        .with_cookies_from(&browser)
        .await;
    let request = page.assert_inertia();
    request.component("consent/address").equals("email", &member.email);
    let tx = request.prop("tx").unwrap().as_str().unwrap().to_owned();
    app.post("/app/account/consent")
        .with_cookies_from(&page)
        .header("X-Inertia", "true")
        .json(json!({"tx": tx, "choice": "allow"}))
        .await
        .assert_inertia()
        .component("consent/address");

    let waiting = format!("/app/account/consent/address?tx={tx}");
    let sent = app
        .post("/app/verify-email")
        .with_cookies_from(&page)
        .form([("tx", tx.as_str())])
        .await;
    sent.assert_redirect_to(&waiting);
    let link = mail.queued::<laravel::auth::VerificationEmail>()[0]
        .mailable()
        .url
        .clone();
    let resume = format!("/app?tx={tx}");
    app.get(&link)
        .with_cookies_from(&page)
        .await
        .assert_redirect_to("/app/verify-email");
    for path in ["/app/verify-email", waiting.as_str()] {
        app.get(path).with_cookies_from(&page).await.assert_redirect_to(&resume);
    }
    app.get(&resume)
        .with_cookies_from(&page)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("shared.email", &member.email);
    let tokens = club.tokens_for(&app, &browser, WITH_EMAIL).await;
    assert_eq!(identity_of(&app, &tokens).await["email"], member.email);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn a_test_application_receives_only_the_address_of_its_owner(app: Application) -> laravel::Result<()> {
    let sandbox = Club::register_in("sandbox").await?;
    let member = User::factory().unverified().create().await?;
    let browser = sign_in(&app, &member).await;
    app.get(sandbox.authorize_url_for(WITH_EMAIL))
        .with_cookies_from(&browser)
        .await
        .assert_inertia()
        .component("consent/show")
        .equals("emailWithheld", true)
        .equals("shared.email", None::<String>);
    let tokens = sandbox.tokens_for(&app, &browser, WITH_EMAIL).await;
    assert_eq!(
        tokens["scope"], "openid",
        "the application learns that it did not receive the address"
    );
    assert!(identity_of(&app, &tokens).await.get("email").is_none());
    let again = app
        .get(sandbox.authorize_url_for(WITH_EMAIL))
        .with_cookies_from(&browser)
        .await;
    assert_eq!(again.status(), 303);

    let owner = sign_in(&app, &sandbox.owner).await;
    let tokens = sandbox.tokens_for(&app, &owner, WITH_EMAIL).await;
    assert_eq!(identity_of(&app, &tokens).await["email"], sandbox.owner.email);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn an_application_works_only_after_approval(app: Application) -> laravel::Result<()> {
    let club = Club::register().await?;
    let browser = sign_in(&app, &club.owner).await;
    app.get(club.authorize_url())
        .with_cookies_from(&browser)
        .await
        .assert_status(400);
    club.exchange(&app, "code", VERIFIER, &club.credentials.secret)
        .await
        .assert_unauthorized();
    Ok(())
}

async fn end_access(event: &str, club: &Club, member: &User) -> laravel::Result<()> {
    match event {
        "withdrawal" => {
            let grant = identity::queries::connections(member).await?.remove(0);
            assert!(actions::revoke_access(member, &grant.client_id, &grant.generation).await?);
        }
        "suspension" => assert!(accounts::actions::set_suspension(&club.admin, member, true).await?),
        "disabled" => assert!(actions::disable_client(&club.owner, &club.client().await?).await?),
        "rotation" => {
            actions::rotate_secret(&club.owner, &club.client().await?).await?;
        }
        _ => unreachable!(),
    }
    Ok(())
}

/// The event ends the member's token and a code still on its way. `others` says if another member keeps access.
async fn assert_ends_access(app: &Application, event: &str, others: bool) -> laravel::Result<()> {
    let club = Club::approved().await?;
    let member = User::factory().create().await?;
    let bystander = User::factory().create().await?;
    let browser = sign_in(app, &member).await;
    let tokens = club.tokens(app, &browser).await;
    let other = club.tokens(app, &sign_in(app, &bystander).await).await;
    let pending = club.code(app, &browser).await;
    app.get("/userinfo").token(access(&tokens)).await.assert_ok();

    end_access(event, &club, &member).await?;

    app.get("/userinfo").token(access(&tokens)).await.assert_unauthorized();
    let late = club.exchange(app, &pending, VERIFIER, &club.credentials.secret).await;
    assert!(late.status().is_client_error());
    let expected = if others { 200 } else { 401 };
    app.get("/userinfo").token(access(&other)).await.assert_status(expected);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn withdrawing_consent_ends_one_members_access(app: Application) -> laravel::Result<()> {
    assert_ends_access(&app, "withdrawal", true).await
}

#[laravel::test(app = common::create)]
async fn suspending_an_account_ends_its_access(app: Application) -> laravel::Result<()> {
    assert_ends_access(&app, "suspension", true).await
}

#[laravel::test(app = common::create)]
async fn disabling_an_application_ends_access_for_everyone(app: Application) -> laravel::Result<()> {
    assert_ends_access(&app, "disabled", false).await
}

#[laravel::test(app = common::create)]
async fn a_new_secret_ends_access_issued_with_the_old_one(app: Application) -> laravel::Result<()> {
    assert_ends_access(&app, "rotation", false).await
}

#[laravel::test(app = common::create)]
async fn a_retired_key_still_verifies_the_tokens_it_signed(app: Application) -> laravel::Result<()> {
    let club = Club::approved().await?;
    let browser = sign_in(&app, &club.owner).await;
    let before = club.tokens(&app, &browser).await;
    let kid = identity::queries::key_status().await?.kid;
    let next = actions::rotate_key(&club.admin, &kid).await?.unwrap();
    assert_ne!(next.kid, kid);
    let after = club.tokens(&app, &browser).await;

    let client_id = &club.credentials.client_id;
    let old = verified_claims(&app, &before, client_id).await;
    let new = verified_claims(&app, &after, client_id).await;
    assert_eq!(old["sub"], new["sub"]);
    assert_eq!(
        decode_header(after["id_token"].as_str().unwrap()).unwrap().kid,
        Some(next.kid)
    );
    app.get("/userinfo").token(access(&before)).await.assert_ok();

    app.travel(16.minutes());
    let keys = app.get("/jwks.json").await.json();
    assert_eq!(keys["keys"].as_array().unwrap().len(), 1);
    Ok(())
}

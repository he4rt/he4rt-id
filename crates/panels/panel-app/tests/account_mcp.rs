#[path = "common/identity.rs"]
mod common;

use accounts::User;
use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use identity::{Client, NewClient, actions};
use laravel::testing::{TestResponse, prelude::*};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

const CALLBACK: &str = "http://127.0.0.1:3344/callback";
const VERIFIER: &str = "verifier-verifier-verifier-verifier-verifier";
const RESOURCE: &str = "https://id.he4rt.test/mcp";
const AUTHORIZE: &str = "/app/mcp/authorize";

struct Agent {
    client: String,
    code: String,
}

impl Agent {
    async fn register(app: &Application, state: &str) -> (String, String) {
        let registered = app
            .post("/oauth/mcp/register")
            .json(json!({"client_name":"Editor","redirect_uris":[CALLBACK],"token_endpoint_auth_method":"none"}))
            .await;
        registered.assert_status(201);
        let client = registered.json()["client_id"].as_str().unwrap().to_owned();
        let challenge = BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(VERIFIER));
        let url = format!(
            "{AUTHORIZE}?client_id={client}&response_type=code&code_challenge_method=S256&code_challenge={challenge}&redirect_uri={CALLBACK}&state={state}&resource={RESOURCE}&scope=mcp"
        );
        (client, url)
    }

    async fn authorize(app: &Application, user: &User, choice: &str, write: bool) -> Self {
        let login = common::sign_in(app, user).await;
        Self::authorize_from(app, &login, choice, write).await
    }

    async fn authorize_from(app: &Application, login: &TestResponse, choice: &str, write: bool) -> Self {
        let (client, url) = Self::register(app, "xyz").await;
        let answer = app.get(url).with_cookies_from(login).await;
        let page = answer.assert_inertia();
        page.component("consent/agent").equals("destination", CALLBACK);
        let decision = app
            .post(AUTHORIZE)
            .with_cookies_from(&answer)
            .header("X-Inertia", "true")
            .json(
                json!({"flow":page.prop("flow").unwrap(),"choice":choice,"edit_apps":write,"revoke_connections":write}),
            )
            .await;
        let location = url::Url::parse(decision.header("x-inertia-location").unwrap()).unwrap();
        let fields: std::collections::HashMap<_, _> = location.query_pairs().collect();
        assert_eq!(fields["state"], "xyz");
        if choice == "deny" {
            assert_eq!(fields["error"], "access_denied");
        }
        Self {
            client,
            code: fields.get("code").map(ToString::to_string).unwrap_or_default(),
        }
    }
    async fn exchange(&self, app: &Application, verifier: &str, resource: &str) -> TestResponse {
        app.post("/oauth/mcp/token")
            .form([
                ("grant_type", "authorization_code"),
                ("client_id", self.client.as_str()),
                ("code", &self.code),
                ("redirect_uri", CALLBACK),
                ("code_verifier", verifier),
                ("resource", resource),
            ])
            .await
    }
    async fn refresh(&self, app: &Application, token: &str) -> TestResponse {
        app.post("/oauth/mcp/token")
            .form([
                ("grant_type", "refresh_token"),
                ("client_id", self.client.as_str()),
                ("refresh_token", token),
                ("resource", RESOURCE),
            ])
            .await
    }
}

async fn rpc(app: &Application, token: &str, method: &str, params: Value) -> TestResponse {
    app.post("/mcp")
        .header("authorization", format!("Bearer {token}"))
        .header("mcp-protocol-version", "2025-11-25")
        .json(json!({"jsonrpc":"2.0","id":1,"method":method,"params":params}))
        .header("accept", "application/json, text/event-stream")
        .await
}

#[laravel::test(app=common::create)]
async fn consent_pkce_resource_and_token_rotation(app: Application) -> laravel::Result<()> {
    app.post("/mcp").await.assert_unauthorized().assert_header(
        "www-authenticate",
        &format!(
            "Bearer resource_metadata=\"{}/.well-known/oauth-protected-resource/mcp\", scope=\"mcp\"",
            common::ISSUER
        ),
    );
    app.get("/.well-known/oauth-protected-resource/mcp")
        .await
        .assert_json_path("resource", RESOURCE);
    app.post("/oauth/mcp/register")
        .json(json!({"redirect_uris":["http://example.org/callback"]}))
        .await
        .assert_status(400);
    let user = User::factory().create().await?;
    let denied = Agent::authorize(&app, &user, "deny", false).await;
    assert!(denied.code.is_empty());
    app.assert_database_count("mcp_grants", 0).await;
    let agent = Agent::authorize(&app, &user, "allow", false).await;
    agent.exchange(&app, &"z".repeat(43), RESOURCE).await.assert_status(400);
    agent.exchange(&app, VERIFIER, common::ISSUER).await.assert_status(400);
    let tokens = agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok().json();
    agent.exchange(&app, VERIFIER, RESOURCE).await.assert_status(400);
    let access = tokens["access_token"].as_str().unwrap();
    app.get("/api/me")
        .header("Authorization", format!("Bearer {access}"))
        .await
        .assert_unauthorized();
    let listed = rpc(&app, access, "tools/list", json!({})).await;
    listed.assert_ok().assert_json_count_at("result.tools", 5);
    let denied = rpc(
        &app,
        access,
        "tools/call",
        json!({"name":"update_application_profile","arguments":{"client_id":"x","published":true}}),
    )
    .await;
    assert!(denied.json()["error"].is_object());
    rpc(&app, access, "tools/call", json!({"name":"get_account","arguments":{}}))
        .await
        .assert_json_path("result.structuredContent.id", user.id);
    let refresh = tokens["refresh_token"].as_str().unwrap();
    app.travel(3601.seconds());
    rpc(&app, access, "tools/list", json!({}))
        .await
        .assert_unauthorized()
        .assert_header(
            "www-authenticate",
            &format!(
                "Bearer resource_metadata=\"{}/.well-known/oauth-protected-resource/mcp\", scope=\"mcp\", error=\"invalid_token\"",
                common::ISSUER
            ),
        );
    let next = agent.refresh(&app, refresh).await.assert_ok().json();
    rpc(&app, next["access_token"].as_str().unwrap(), "tools/list", json!({}))
        .await
        .assert_ok();
    agent.refresh(&app, refresh).await.assert_status(400);
    rpc(&app, next["access_token"].as_str().unwrap(), "tools/list", json!({}))
        .await
        .assert_unauthorized();
    Ok(())
}

#[laravel::test(app=common::create)]
async fn tools_are_limited_to_the_owner_even_for_administrators(app: Application) -> laravel::Result<()> {
    let user = User::factory().admin().create().await?;
    let other = User::factory().create().await?;
    let agent = Agent::authorize(&app, &user, "allow", true).await;
    let tokens = agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok().json();
    let access = tokens["access_token"].as_str().unwrap();
    let register = async |owner: &User| {
        actions::register_client(
            owner,
            NewClient {
                project: Some("Clube".into()),
                name: "Clube".into(),
                environment: "sandbox".into(),
                callback: "http://localhost:8000/".into(),
                profile: Default::default(),
            },
        )
        .await
    };
    let (mine, credentials) = register(&user).await?;
    let (foreign, _) = register(&other).await?;
    let list = rpc(
        &app,
        access,
        "tools/call",
        json!({"name":"list_applications","arguments":{}}),
    )
    .await;
    list.assert_ok()
        .assert_json_count_at("result.structuredContent.applications", 1);
    assert!(!list.json().to_string().contains(&credentials.secret));
    assert!(!list.json().to_string().contains(&foreign.client_id));
    let edit = async |id: &str| {
        let args = json!({"client_id": id, "description": "Clube de leitura", "published": true});
        rpc(
            &app,
            access,
            "tools/call",
            json!({"name": "update_application_profile", "arguments": args}),
        )
        .await
    };
    edit(&foreign.client_id).await.assert_json_path("result.isError", true);
    edit(&mine.client_id)
        .await
        .assert_json_path("result.structuredContent.published", true);
    assert!(!Client::find_or_fail(foreign.id).await?.published);
    assert!(Client::find_or_fail(mine.id).await?.published);
    let login = common::sign_in(&app, &user).await;
    let page = app.get("/app").with_cookies_from(&login).await;
    let id = page.assert_inertia().prop("agents.0.id").unwrap().as_u64().unwrap();
    let path = format!("/app/account/agents/{id}");
    app.delete(&path)
        .with_cookies_from(&common::sign_in(&app, &other).await)
        .json(json!({}))
        .await
        .assert_not_found();
    app.delete(path)
        .with_cookies_from(&login)
        .json(json!({}))
        .await
        .assert_redirect();
    rpc(&app, access, "tools/list", json!({})).await.assert_unauthorized();
    Ok(())
}

#[laravel::test(app=common::create)]
async fn an_agent_can_only_withdraw_the_exact_connection_after_confirmation(app: Application) -> laravel::Result<()> {
    use laravel::model::create;

    let member = User::factory().create().await?;
    let other = User::factory().create().await?;
    let agent = Agent::authorize(&app, &member, "allow", true).await;
    let tokens = agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok().json();
    let token = tokens["access_token"].as_str().unwrap();
    create!(Client {
        client_id: "clube",
        owner: "owner",
        name: "Clube",
        callback: "https://clube.example/login",
        status: "active"
    })
    .await?;
    for (account, generation) in [(member.id, "current"), (other.id, "another")] {
        create!(identity::Grant {
            account,
            client_id: "clube",
            generation
        })
        .await?;
    }
    let connections = rpc(
        &app,
        token,
        "tools/call",
        json!({"name":"list_connections","arguments":{}}),
    )
    .await;
    connections
        .assert_json_count_at("result.structuredContent.connections", 1)
        .assert_json_path("result.structuredContent.connections.0.connection_id", "current");
    let withdraw = async |id: &str, confirmed: bool| {
        let args = json!({"client_id":"clube","connection_id":id,"confirmed":confirmed});
        rpc(
            &app,
            token,
            "tools/call",
            json!({"name":"revoke_connection","arguments":args}),
        )
        .await
    };
    withdraw("another", true).await.assert_json_path("result.isError", true);
    withdraw("current", false)
        .await
        .assert_json_path("result.isError", true);
    withdraw("current", true)
        .await
        .assert_json_path("result.structuredContent.revoked", true);
    assert!(identity::queries::connections(&member).await?.is_empty());
    assert_eq!(identity::queries::connections(&other).await?.len(), 1);
    Ok(())
}

#[laravel::test(app=common::create)]
async fn expired_and_suspended_sessions_cannot_be_renewed(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let expired = Agent::authorize(&app, &user, "allow", false).await;
    app.travel(61.seconds());
    expired.exchange(&app, VERIFIER, RESOURCE).await.assert_status(400);
    let agent = Agent::authorize(&app, &user, "allow", true).await;
    let tokens = agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok().json();
    let access = tokens["access_token"].as_str().unwrap();
    app.post("/mcp")
        .header("Authorization", format!("Bearer {access}"))
        .header("origin", "https://unrelated.example")
        .json(json!({}))
        .await
        .assert_forbidden();
    accounts::actions::set_suspension(&admin, &user, true).await?;
    rpc(&app, access, "tools/list", json!({})).await.assert_unauthorized();
    agent
        .refresh(&app, tokens["refresh_token"].as_str().unwrap())
        .await
        .assert_status(400);
    Ok(())
}

#[laravel::test(app=common::create)]
async fn a_registration_link_only_prefills_for_its_owner_for_fifteen_minutes(app: Application) -> laravel::Result<()> {
    app.freeze_time();
    let owner = User::factory().create().await?;
    let other = User::factory().create().await?;
    let agent = Agent::authorize(&app, &owner, "allow", false).await;
    let tokens = agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok().json();
    let draft = rpc(
        &app,
        tokens["access_token"].as_str().unwrap(),
        "tools/call",
        json!({
            "name": "prepare_application",
            "arguments": {"name": "Clube", "environment": "sandbox", "callback": CALLBACK}
        }),
    )
    .await;
    let result = draft.assert_ok().json();
    let path = result["result"]["structuredContent"]["registration_url"]
        .as_str()
        .unwrap()
        .strip_prefix(common::ISSUER)
        .unwrap();
    let open = async |user: &User| {
        app.get(path)
            .with_cookies_from(&common::sign_in(&app, user).await)
            .await
    };
    open(&owner)
        .await
        .assert_inertia()
        .equals("draft.name", "Clube")
        .equals("draftUnavailable", false);
    open(&other)
        .await
        .assert_inertia()
        .equals("draft", Value::Null)
        .equals("draftUnavailable", true);
    app.travel(901.seconds());
    open(&owner)
        .await
        .assert_inertia()
        .equals("draft", Value::Null)
        .equals("draftUnavailable", true);
    assert!(identity::queries::published_by(&owner).await?.is_empty());
    Ok(())
}

#[derive(Clone, Copy)]
enum SecurityAction {
    SignOutOthers,
    SignOutAll,
    ChangePassword,
    ResetPassword,
}

#[laravel::test(app = common::create)]
async fn collective_sign_out_revokes_agents_even_on_the_only_device(app: Application) -> laravel::Result<()> {
    verify_security_effects(&app, SecurityAction::SignOutOthers, false).await
}

#[laravel::test(app = common::create)]
async fn collective_sign_out_keeps_only_the_current_browser_and_personal_token(
    app: Application,
) -> laravel::Result<()> {
    verify_security_effects(&app, SecurityAction::SignOutOthers, true).await
}

#[laravel::test(app = common::create)]
async fn signing_out_everywhere_preserves_only_the_personal_token(app: Application) -> laravel::Result<()> {
    verify_security_effects(&app, SecurityAction::SignOutAll, true).await
}

#[laravel::test(app = common::create)]
async fn a_password_change_preserves_only_the_current_browser(app: Application) -> laravel::Result<()> {
    verify_security_effects(&app, SecurityAction::ChangePassword, true).await
}

#[laravel::test(app = common::create)]
async fn a_password_reset_revokes_all_sessions_tokens_and_agents(app: Application) -> laravel::Result<()> {
    verify_security_effects(&app, SecurityAction::ResetPassword, true).await
}

async fn verify_security_effects(
    app: &Application,
    action: SecurityAction,
    another_device: bool,
) -> laravel::Result<()> {
    use SecurityAction::*;
    let user = User::factory().create().await?;
    let token = laravel::auth::PersonalAccessToken::create(&user, "CLI")
        .scopes([accounts::identity::ACCOUNT_READ])
        .await?;
    let bearer = format!("Bearer {}", token.plain_text());
    let login = common::sign_in(app, &user).await;
    let other = if another_device {
        Some(common::sign_in(app, &user).await)
    } else {
        None
    };
    let agent = Agent::authorize_from(app, &login, "allow", false).await;
    let issued = agent.exchange(app, VERIFIER, RESOURCE).await.assert_ok().json();
    let access = issued["access_token"].as_str().unwrap();
    app.get("/api/me").header("authorization", &bearer).await.assert_ok();
    rpc(app, access, "tools/list", json!({})).await.assert_ok();
    let security = "/app/account/security";
    app.get(security)
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .has_count("devices", 1 + usize::from(another_device));
    let response = match action {
        SignOutOthers => {
            app.delete("/app/account/other-sessions")
                .with_cookies_from(&login)
                .json(json!({"password":"password"}))
                .await
        }
        SignOutAll => {
            app.delete("/app/account/sessions")
                .with_cookies_from(&login)
                .json(json!({}))
                .await
        }
        ChangePassword => {
            app.put(security)
                .with_cookies_from(&login)
                .form([
                    ("current_password", "password"),
                    ("password", "new-password"),
                    ("password_confirmation", "new-password"),
                ])
                .await
        }
        ResetPassword => {
            let mail = laravel::mail::fake();
            app.post("/forgot-password")
                .form([("email", user.email.as_str())])
                .await
                .assert_redirect();
            let emails = mail.queued::<laravel::auth::ResetPasswordEmail>();
            app.post("/reset-password")
                .form([
                    ("email", user.email.as_str()),
                    ("token", emails[0].mailable().token.as_str()),
                    ("password", "new-password"),
                    ("password_confirmation", "new-password"),
                ])
                .await
        }
    };
    if matches!(action, SignOutOthers | ChangePassword) {
        response.assert_redirect_to(security);
        app.get(security).with_cookies_from(&response).await.assert_ok();
    } else {
        response.assert_redirect_to("/login");
        app.get(security)
            .with_cookies_from(&login)
            .await
            .assert_redirect_to("/login");
    }
    if let Some(other) = other {
        app.get(security)
            .with_cookies_from(&other)
            .await
            .assert_redirect_to("/login");
    }
    rpc(app, access, "tools/list", json!({})).await.assert_unauthorized();
    let api = app.get("/api/me").header("authorization", &bearer).await;
    if matches!(action, ChangePassword | ResetPassword) {
        api.assert_unauthorized();
    } else {
        api.assert_ok();
    }
    Ok(())
}

async fn open_request(app: &Application, login: &TestResponse, url: &str) -> String {
    let response = app.get(url).with_cookies_from(login).await;
    let page = response.assert_inertia();
    page.component("consent/agent")
        .equals("answered", false)
        .missing("challenge")
        .missing("state");
    page.prop("flow").unwrap().as_str().unwrap().to_owned()
}

async fn decide_request(app: &Application, login: &TestResponse, flow: &str, choice: &str) -> TestResponse {
    app.post(AUTHORIZE)
        .with_cookies_from(login)
        .header("X-Inertia", "true")
        .json(json!({"flow": flow, "choice": choice}))
        .await
}

#[laravel::test(app = common::create)]
async fn independent_agent_requests_can_be_decided_in_either_order(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    for deny_first in [true, false] {
        let (_, url_a) = Agent::register(&app, "one").await;
        let (client, url_b) = Agent::register(&app, "two").await;
        let a = open_request(&app, &login, &url_a).await;
        let b = open_request(&app, &login, &url_b).await;
        assert_ne!(a, b);
        let mut requests = [(&a, "deny", "one"), (&b, "allow", "two")];
        if !deny_first {
            requests.reverse();
        }
        for (flow, choice, state) in requests {
            let result = decide_request(&app, &login, flow, choice).await;
            let url = url::Url::parse(result.header("x-inertia-location").unwrap()).unwrap();
            let fields: std::collections::HashMap<_, _> = url.query_pairs().collect();
            assert_eq!(fields["state"], state);
            if choice == "deny" {
                assert_eq!(fields["error"], "access_denied");
            } else {
                let agent = Agent {
                    client: client.clone(),
                    code: fields["code"].to_string(),
                };
                agent.exchange(&app, VERIFIER, RESOURCE).await.assert_ok();
            }
            decide_request(&app, &login, flow, "allow").await.assert_status(410);
        }
    }
    app.assert_database_count("mcp_grants", 2).await;
    Ok(())
}

#[laravel::test(app = common::create)]
async fn duplicate_tabs_share_one_decision_even_after_refusal(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    for (first, second) in [("allow", "deny"), ("deny", "allow")] {
        let (_, url) = Agent::register(&app, "same").await;
        let a = open_request(&app, &login, &url).await;
        let b = open_request(&app, &login, &url).await;
        assert_eq!(a, b);
        decide_request(&app, &login, &a, first).await.assert_status(409);
        decide_request(&app, &login, &b, second).await.assert_status(410);
        app.get(&url)
            .with_cookies_from(&login)
            .await
            .assert_inertia()
            .equals("answered", true);
    }
    app.assert_database_count("mcp_grants", 1).await;
    Ok(())
}

#[laravel::test(app = common::create)]
async fn agent_requests_are_scoped_to_the_browser_bounded_and_expire_separately(
    app: Application,
) -> laravel::Result<()> {
    app.freeze_time();
    let user = User::factory().create().await?;
    let login = common::sign_in(&app, &user).await;
    let other = common::sign_in(&app, &user).await;
    let (_, url) = Agent::register(&app, "first").await;
    let first = open_request(&app, &login, &url).await;
    let next = open_request(&app, &login, &url.replace("state=first", "state=next")).await;
    app.travel(60.seconds());
    let mut latest = String::new();
    for index in 1..=7 {
        latest = open_request(&app, &login, &url.replace("state=first", &format!("state={index}"))).await;
    }
    decide_request(&app, &login, &first, "allow").await.assert_status(410);
    decide_request(&app, &other, &latest, "allow").await.assert_status(410);
    app.travel(540.seconds());
    decide_request(&app, &login, &next, "allow").await.assert_status(410);
    decide_request(&app, &login, &latest, "allow").await.assert_status(409);
    app.assert_database_count("mcp_grants", 1).await;
    Ok(())
}

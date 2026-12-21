//! Bancada local. O harness HTTPS injeta uma identidade sintética após concluir a interação.
use argon2::{Argon2, password_hash::PasswordHasher};
use authkestra_engine::{
    TokenManager,
    auth::state::{IDENTITY_ATTR_AUTH_TIME, Identity},
    store::{KvStore, memory::MemoryStore},
};
use authkestra_op::{
    AuthorizationCode, ClientRegistration, OpConfig, device::DeviceCodeSession, handlers::*, refresh::RefreshToken,
    store::CompositeOpStore,
};
use serde_json::{Value, json};
use std::{
    env, fs,
    io::{self, BufRead},
    time::Duration,
};

fn key(config: &OpConfig, id: &str) -> TokenManager {
    let private = fs::read(std::path::Path::new(&env::var("KEY_DIR").unwrap()).join(format!("{id}.pem"))).unwrap();
    let keys = TokenManager::new_asymmetric(&private, Some(config.issuer.clone()), Some(id.into())).unwrap();
    if env::var("MODE").as_deref() == Ok("residual") {
        keys.with_leeway(0)
    } else {
        keys
    }
}

#[tokio::main]
async fn main() {
    let config = OpConfig {
        issuer: "https://localhost:19443".into(),
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: 60,
        access_token_ttl_secs: if env::var("MODE").as_deref() == Ok("residual") {
            5
        } else {
            300
        },
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let clients = MemoryStore::<ClientRegistration>::new();
    for (name, port) in [("academy", 19101), ("conf", 19102)] {
        let secret = env::var(format!("{}_SECRET", name.to_uppercase())).unwrap();
        let hash = Argon2::default().hash_password(secret.as_bytes()).unwrap().to_string();
        let client = serde_json::from_value(json!({
            "client_id":name,"redirect_uris":[format!("http://127.0.0.1:{port}/callback")],
            "scopes":["openid"],"grant_types":["authorization_code"],
            "client_secret_hash":hash,"token_endpoint_auth_method":"client_secret_basic",
            "require_pkce":true,"allowed_audiences":[]
        }))
        .unwrap();
        clients.set(name, client, Duration::from_secs(600)).await.unwrap();
    }
    let mut store = CompositeOpStore::new(
        clients,
        MemoryStore::<AuthorizationCode>::new(),
        MemoryStore::<RefreshToken>::new(),
        MemoryStore::<DeviceCodeSession>::new(),
    );
    let mut active = key(&config, "first");
    let mut previous = None;
    for line in io::stdin().lock().lines() {
        let input: Value = serde_json::from_str(&line.unwrap()).unwrap();
        let data = input["data"].clone();
        let output = match input["cmd"].as_str().unwrap() {
            "discovery" => {
                let mut metadata = OidcDiscovery::from_config(&config);
                metadata.token_endpoint_auth_methods_supported = vec!["client_secret_basic".into()];
                metadata
                    .claims_supported
                    .retain(|name| !matches!(name.as_str(), "name" | "email"));
                metadata.claims_supported.extend(["nonce".into(), "auth_time".into()]);
                json!(metadata)
            }
            "rotate" => {
                previous = active.public_jwk();
                active = key(&config, "second");
                json!({"ok":true})
            }
            "jwks" => json!(JwksResponse::new(
                active.public_jwk().into_iter().chain(previous.clone())
            )),
            "authorize" => {
                let identity = Identity {
                    provider_id: "local".into(),
                    external_id: "pessoa-teste".into(),
                    username: None,
                    email: None,
                    attributes: [(
                        IDENTITY_ATTR_AUTH_TIME.to_string(),
                        input["time"].as_i64().unwrap().to_string(),
                    )]
                    .into(),
                };
                let request = serde_json::from_value(data).unwrap();
                match handle_authorize(request, identity, &config, &mut store).await {
                    AuthorizeOutcome::Redirect(url) => json!({"location":url}),
                    AuthorizeOutcome::ReauthenticationRequired(_) => json!({"interaction":true}),
                    _ => json!({"error":"invalid_request"}),
                }
            }
            "token" => {
                let request = serde_json::from_value(data).unwrap();
                match handle_token(request, input["auth"].as_str(), &config, &mut store, &active).await {
                    Ok(res) => json!(res),
                    Err(err) => json!({"error":err.error}),
                }
            }
            "userinfo" => {
                let request = UserInfoRequest::new(data.as_str().unwrap().into());
                match handle_userinfo(request, &config, &active, &mut store).await {
                    Ok(res) => json!(res),
                    Err(err) => json!({"error":err.error}),
                }
            }
            _ => panic!("Comando de ensaio desconhecido"),
        };
        println!("{output}");
    }
}

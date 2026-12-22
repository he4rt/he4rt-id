//! Simula uma decisão de login concluída, exercitando os handlers sem HTTP.
use argon2::password_hash::PasswordHasher;
use authkestra_engine::{
    TokenManager,
    auth::state::Identity,
    store::{KvStore, memory::MemoryStore},
};
use authkestra_op::{
    device::DeviceCodeSession, handlers::*, refresh::RefreshToken, store::CompositeOpStore, *,
};
use base64::{
    Engine,
    engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD},
};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::{
    io::Write,
    process::{Command, Stdio},
    time::Duration,
};

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn cliente_confidencial_s256_nonce_assinatura_e_uso_unico() {
    let config = OpConfig {
        issuer: "https://id.example".into(),
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: 60,
        access_token_ttl_secs: 300,
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let discovery = serde_json::to_value(OidcDiscovery::from_config(&config)).unwrap();
    assert_eq!(
        discovery["code_challenge_methods_supported"],
        json!(["S256"])
    );
    let callback = "https://app.example/callback";
    let secret = argon2::Argon2::default()
        .hash_password(b"teste")
        .unwrap()
        .to_string();
    let client: ClientRegistration = serde_json::from_value(json!({
        "client_id":"app-a","redirect_uris":[callback],"scopes":["openid"],"grant_types":["authorization_code"],
        "client_secret_hash":secret,"token_endpoint_auth_method":"client_secret_basic","require_pkce":true,
        "allowed_audiences":[]
    })).unwrap();
    let clients = MemoryStore::<ClientRegistration>::new();
    clients
        .set("app-a", client, Duration::from_secs(600))
        .await
        .unwrap();
    let mut store = CompositeOpStore::new(
        clients,
        MemoryStore::<AuthorizationCode>::new(),
        MemoryStore::<RefreshToken>::new(),
        MemoryStore::<DeviceCodeSession>::new(),
    );
    let person = Identity {
        provider_id: "local".into(),
        external_id: "pessoa-teste".into(),
        email: Some("local@example.test".into()),
        username: None,
        attributes: Default::default(),
    };
    let verifier = "V".repeat(64);
    let payload = json!({"client_id":"app-a","redirect_uri":callback,"response_type":"code","scope":"openid",
       "code_challenge_method":"S256","code_challenge":URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes())),
       "nonce":"nonce-teste","state":"estado"});
    let mut other_callback = payload.clone();
    other_callback["redirect_uri"] = json!("https://app.example/other");
    assert!(matches!(
        handle_authorize(
            serde_json::from_value(other_callback).unwrap(),
            person.clone(),
            &config,
            &mut store
        )
        .await,
        AuthorizeOutcome::DirectError(_)
    ));
    for (field, value) in [
        ("code_challenge_method", "plain"),
        ("scope", "openid email"),
    ] {
        let mut rejected = payload.clone();
        rejected[field] = json!(value);
        let AuthorizeOutcome::Redirect(location) = handle_authorize(
            serde_json::from_value(rejected).unwrap(),
            person.clone(),
            &config,
            &mut store,
        )
        .await
        else {
            panic!("esperava erro no retorno cadastrado")
        };
        let uri = url::Url::parse(&location).unwrap();
        assert!(uri.query_pairs().any(|(k, _)| k == "error"));
        assert!(!uri.query_pairs().any(|(k, _)| k == "code"));
    }
    let req = serde_json::from_value(payload).unwrap();
    let AuthorizeOutcome::Redirect(target) =
        handle_authorize(req, person, &config, &mut store).await
    else {
        panic!("retorno esperado")
    };
    let url = url::Url::parse(&target).unwrap();
    let params = url
        .query_pairs()
        .collect::<std::collections::HashMap<_, _>>();
    assert_eq!(params["state"], "estado");
    let mut token_req = TokenRequest::new("authorization_code".into());
    token_req.code = Some(params["code"].to_string());
    token_req.code_verifier = Some(verifier);
    token_req.redirect_uri = Some(callback.into());
    let header = format!("Basic {}", STANDARD.encode("app-a:teste"));
    let pem = Command::new("openssl")
        .args(["genrsa", "2048"])
        .output()
        .unwrap();
    assert!(pem.status.success());
    let tokens = TokenManager::new_asymmetric(
        &pem.stdout,
        Some(config.issuer.clone()),
        Some("local".into()),
    )
    .unwrap();
    let jwks = JwksResponse::new(tokens.public_jwk());
    let mut jobs = vec![];
    let barrier = std::sync::Arc::new(tokio::sync::Barrier::new(2));
    for _ in 0..2 {
        let (req, auth, mut storage, cfg, manager, sync) = (
            token_req.clone(),
            header.clone(),
            store.clone(),
            config.clone(),
            tokens.clone(),
            barrier.clone(),
        );
        jobs.push(tokio::spawn(async move {
            sync.wait().await;
            handle_token(req, Some(&auth), &cfg, &mut storage, &manager).await
        }));
    }
    let a = jobs.pop().unwrap().await.unwrap();
    let b = jobs.pop().unwrap().await.unwrap();
    let (response, error) = match (a, b) {
        (Ok(ok), Err(err)) | (Err(err), Ok(ok)) => (ok, err),
        (Err(e), Err(f)) => panic!("{} {}", e.error, f.error),
        _ => panic!("duas emissões"),
    };
    assert_eq!(error.error, "invalid_grant");
    let mut node = Command::new("node")
        .arg("../tests/conferir.mjs")
        .stdin(Stdio::piped())
        .spawn()
        .unwrap();
    node.stdin
        .take()
        .unwrap()
        .write_all(&serde_json::to_vec(&(response, jwks)).unwrap())
        .unwrap();
    assert!(node.wait().unwrap().success());
}

//! Worker do ensaio. O orquestrador transmite a fixture por pipes privados.
use argon2::{Argon2, password_hash::PasswordHasher};
use authkestra_engine::{TokenManager, auth::state::Identity};
use authkestra_op::{OpConfig, handlers::*};
use authkestra_store_sqlx::SqlxOpStore;
use base64::{
    Engine,
    engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD},
};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use sqlx::{PgPool, Postgres};
use std::{io, time::Duration};

const CALLBACK: &str = "https://rp.example/cb";
type Store = SqlxOpStore<Postgres>;

async fn initialize(store: &Store, pool: &PgPool, secret: &str) {
    store.migrate().await.unwrap();
    let hash = Argon2::default().hash_password(secret.as_bytes()).unwrap().to_string();
    sqlx::query(
        r#"INSERT INTO authkestra.oauth_clients
        (client_id,client_secret_hash,redirect_uris,grant_types,scopes,allowed_audiences,token_endpoint_auth_method)
        VALUES ($1, $2, $3, '["authorization_code"]', '["openid"]', '[]', '"client_secret_basic"')"#,
    )
    .bind("rp")
    .bind(hash)
    .bind(json!([CALLBACK]))
    .execute(pool)
    .await
    .unwrap();
    let version: String = sqlx::query_scalar("SHOW server_version").fetch_one(pool).await.unwrap();
    println!("{}", json!(version));
}

async fn authorize(store: &mut Store, config: &OpConfig, verifier: &str, nonce: &str) {
    let person = Identity {
        provider_id: "local".into(),
        external_id: "person".into(),
        email: None,
        username: None,
        attributes: Default::default(),
    };
    let req = serde_json::from_value(json!({
        "client_id":"rp","redirect_uri":CALLBACK,"response_type":"code","scope":"openid",
        "code_challenge_method":"S256","code_challenge":URL_SAFE_NO_PAD.encode(Sha256::digest(verifier)),
        "nonce":nonce
    }))
    .unwrap();
    let AuthorizeOutcome::Redirect(target) = handle_authorize(req, person, config, store).await else {
        panic!("autorização recusada")
    };
    let url = url::Url::parse(&target).unwrap();
    let (_, code) = url.query_pairs().find(|(k, _)| k == "code").expect("sem código");
    println!("{}", json!(code));
}

async fn barrier(pool: &PgPool, code: &str) {
    // O bloqueio só é liberado quando as duas instâncias já disputam a mesma linha.
    let mut tx = pool.begin().await.unwrap();
    sqlx::query("SELECT code FROM authkestra.oauth_codes WHERE code=$1 FOR UPDATE")
        .bind(code)
        .fetch_one(&mut *tx)
        .await
        .unwrap();
    println!("locked");
    for _ in 0..300 {
        let n: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM pg_stat_activity WHERE datname=current_database()
            AND wait_event_type='Lock' AND query LIKE 'UPDATE authkestra.oauth_codes SET used%'",
        )
        .fetch_one(pool)
        .await
        .unwrap();
        if n == 2 {
            tx.commit().await.unwrap();
            println!("2");
            return;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    panic!("não houve duas disputas simultâneas");
}

#[tokio::main(flavor = "current_thread")]
async fn main() {
    let data: Value = serde_json::from_reader(io::stdin()).unwrap();
    let get = |k: &str| data[k].as_str().unwrap();
    let url = format!(
        "postgres://postgres:{}@127.0.0.1:{}/he4rt_lab?sslmode=disable",
        get("password"),
        get("port")
    );
    let pool = PgPool::connect(&url).await.unwrap();
    let mut store = Store::new(pool.clone());
    let config = OpConfig {
        issuer: "https://id.example".into(),
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: data["ttl"].as_i64().unwrap_or(90),
        access_token_ttl_secs: 300,
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let keys =
        TokenManager::new_asymmetric(get("pem").as_bytes(), Some(config.issuer.clone()), Some("lab".into())).unwrap();
    match get("op") {
        "init" => initialize(&store, &pool, get("secret")).await,
        "issue" => authorize(&mut store, &config, get("verifier"), get("nonce")).await,
        "hold" => barrier(&pool, get("code")).await,
        "check" => {
            let req = UserInfoRequest::new(get("access").into());
            let result = handle_userinfo(req, &config, &keys, &mut store).await;
            println!("{}", result.is_ok_and(|r| r.sub == "person"));
        }
        "token" => {
            let mut req = TokenRequest::new("authorization_code".into());
            req.code = Some(get("code").into());
            req.redirect_uri = Some(data["callback"].as_str().unwrap_or(CALLBACK).into());
            req.code_verifier = data["verifier"].as_str().map(str::to_owned);
            let header = format!("Basic {}", STANDARD.encode(format!("rp:{}", get("secret"))));
            match handle_token(req, Some(&header), &config, &mut store, &keys).await {
                Err(e) => println!("{}", json!({"status":e.error})),
                Ok(res) => {
                    let id = res.id_token.unwrap();
                    let claims = keys.validate_token(&id, Some("rp")).unwrap();
                    assert!(claims.extra["nonce"] == data["nonce"] && claims.sub == "person");
                    assert!(keys.validate_token(&id, Some("outro")).is_err());
                    println!("{}", json!({"status":"ok","access":res.access_token}));
                }
            }
        }
        _ => panic!("operação inválida"),
    }
}

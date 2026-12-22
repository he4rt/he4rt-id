//! Emissor privado do laboratório. Só o controlador local pode enviar comandos pelo pipe.
use argon2::{Argon2, password_hash::PasswordHasher};
use authkestra_engine::{
    TokenManager,
    auth::state::{IDENTITY_ATTR_AUTH_TIME, Identity},
};
use authkestra_op::{OpConfig, handlers::*};
use authkestra_store_sqlx::SqlxOpStore;
use serde_json::{Value, json};
use sqlx::PgPool;
use std::{
    env,
    io::{self, BufRead},
};

async fn register(pool: &PgPool, issuer: &str, input: &Value) {
    let hash = Argon2::default()
        .hash_password(input["secret"].as_str().unwrap().as_bytes())
        .unwrap()
        .to_string();
    sqlx::query(
        r#"INSERT INTO authkestra.oauth_clients
        (client_id,client_secret_hash,redirect_uris,grant_types,scopes,allowed_audiences,token_endpoint_auth_method)
        VALUES ('academy', $1, $2, '["authorization_code"]', '["openid"]', $3, '"client_secret_basic"')"#,
    )
    .bind(hash)
    .bind(json!([input["callback"]]))
    .bind(json!([format!("{issuer}/userinfo")]))
    .execute(pool)
    .await
    .unwrap();
    sqlx::query(
        "CREATE TABLE authkestra.lab_grants (
        account_id bigint PRIMARY KEY, subject uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
        client_id text NOT NULL CHECK(client_id='academy'), scope text NOT NULL CHECK(scope='openid'),
        granted_at timestamptz NOT NULL DEFAULT now())",
    )
    .execute(pool)
    .await
    .unwrap();
}

#[tokio::main(flavor = "current_thread")]
async fn main() {
    let pool = PgPool::connect(&env::var("DATABASE_URL").unwrap()).await.unwrap();
    let mut store = SqlxOpStore::new(pool.clone());
    let config = OpConfig {
        issuer: env::var("ISSUER").unwrap(),
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: 60,
        access_token_ttl_secs: 300,
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let mut active = None;
    let mut barrier = None;
    for line in io::stdin().lock().lines() {
        let input: Value = serde_json::from_str(&line.unwrap()).unwrap();
        let output = match input["cmd"].as_str().unwrap() {
            "init" => {
                store.migrate().await.unwrap();
                register(&pool, &config.issuer, &input).await;
                json!(true)
            }
            "activate" => {
                let keys = TokenManager::new_asymmetric(
                    input["pem"].as_str().unwrap().as_bytes(),
                    Some(config.issuer.clone()),
                    Some(input["kid"].as_str().unwrap().to_owned()),
                )
                .unwrap();
                let public = keys.public_jwk().unwrap();
                active = Some(keys);
                json!(public)
            }
            "discovery" => {
                let mut meta = OidcDiscovery::from_config(&config);
                meta.token_endpoint_auth_methods_supported = vec!["client_secret_basic".into()];
                meta.claims_supported
                    .retain(|v| !matches!(v.as_str(), "name" | "email"));
                meta.claims_supported.extend(["nonce".into(), "auth_time".into()]);
                json!(meta)
            }
            "authorize" => {
                let sub: String = sqlx::query_scalar(
                    "INSERT INTO authkestra.lab_grants(account_id,client_id,scope)
                    VALUES ($1,'academy','openid') ON CONFLICT(account_id) DO UPDATE
                    SET granted_at=now() RETURNING subject::text",
                )
                .bind(input["user_id"].as_i64().unwrap())
                .fetch_one(&pool)
                .await
                .unwrap();
                let identity = Identity {
                    provider_id: "local".into(),
                    external_id: sub,
                    username: None,
                    email: None,
                    attributes: [(
                        IDENTITY_ATTR_AUTH_TIME.to_string(),
                        input["auth_time"].as_i64().unwrap().to_string(),
                    )]
                    .into(),
                };
                let req = serde_json::from_value(input["data"].clone()).unwrap();
                match handle_authorize(req, identity, &config, &mut store).await {
                    AuthorizeOutcome::Redirect(location) => json!({"location":location}),
                    _ => json!({"error":"invalid_request"}),
                }
            }
            "token" => {
                let req = serde_json::from_value(input["data"].clone()).unwrap();
                match handle_token(
                    req,
                    input["auth"].as_str(),
                    &config,
                    &mut store,
                    active.as_ref().unwrap(),
                )
                .await
                {
                    Ok(tokens) => json!(tokens),
                    Err(error) => json!({"error":error.error}),
                }
            }
            "lock" => {
                let mut tx = pool.begin().await.unwrap();
                sqlx::query("SELECT code FROM authkestra.oauth_codes WHERE code=$1 FOR UPDATE")
                    .bind(input["code"].as_str().unwrap())
                    .fetch_one(&mut *tx)
                    .await
                    .unwrap();
                barrier = Some(tx);
                json!(true)
            }
            "release" => {
                let tx = barrier.take().unwrap();
                let mut blocked = 0_i64;
                for _ in 0..200 {
                    // A transação retém o código. Consultar a atividade em outra conexão.
                    blocked = sqlx::query_scalar(
                        "SELECT COUNT(*) FROM pg_stat_activity
                      WHERE datname=current_database() AND wait_event_type='Lock'
                      AND query LIKE 'UPDATE authkestra.oauth_codes SET used%'",
                    )
                    .fetch_one(&pool)
                    .await
                    .unwrap();
                    if blocked == 2 {
                        break;
                    }
                    tokio::time::sleep(std::time::Duration::from_millis(50)).await;
                }
                tx.commit().await.unwrap();
                json!(blocked)
            }
            "counts" => {
                let row: (i64, i64) = sqlx::query_as(
                    "SELECT (SELECT COUNT(*) FROM authkestra.oauth_codes),
                    (SELECT COUNT(*) FROM authkestra.lab_grants)",
                )
                .fetch_one(&pool)
                .await
                .unwrap();
                json!(row)
            }
            _ => panic!("comando desconhecido"),
        };
        println!("{output}");
    }
}

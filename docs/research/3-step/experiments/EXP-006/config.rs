use authkestra_engine::TokenManager;
use authkestra_op::{
    OpConfig,
    handlers::{JwksResponse, OidcDiscovery},
};
use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    let dir = PathBuf::from(env::args_os().nth(1).expect("diretório temporário"));
    let config = OpConfig {
        issuer: "https://id.example.test".into(),
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: 60,
        access_token_ttl_secs: 300,
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let mut metadata = OidcDiscovery::from_config(&config);
    assert_eq!(metadata.subject_types_supported, ["public"]);
    assert_eq!(metadata.code_challenge_methods_supported.as_deref().unwrap(), ["S256"]);
    // O piloto não oferece clientes públicos nem entrega atributos de perfil.
    metadata.token_endpoint_auth_methods_supported = vec!["client_secret_basic".into()];
    metadata
        .claims_supported
        .retain(|name| !matches!(name.as_str(), "name" | "email"));
    metadata.claims_supported.extend(["nonce".into(), "auth_time".into()]);
    let pem = Command::new("openssl").args(["genrsa", "2048"]).output().unwrap();
    assert!(pem.status.success());
    let keys = TokenManager::new_asymmetric(&pem.stdout, Some(config.issuer), Some("probe".into())).unwrap();
    let jwks = JwksResponse::new(keys.public_jwk());
    assert_eq!(jwks.keys.len(), 1);
    fs::create_dir_all(dir.join(".well-known")).unwrap();
    fs::write(
        dir.join(".well-known/openid-configuration"),
        serde_json::to_vec(&metadata).unwrap(),
    )
    .unwrap();
    fs::write(dir.join("jwks.json"), serde_json::to_vec(&jwks).unwrap()).unwrap();
}

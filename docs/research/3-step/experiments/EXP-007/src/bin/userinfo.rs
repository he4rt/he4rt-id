//! Recurso Bearer isolado. Recebe somente JWKS público e tokens pelo pipe da bancada.
use authkestra_resource::jwt::{Jwks, JwksCache, validate_jwt_generic};
use jsonwebtoken::{Algorithm, Validation, decode_header, get_current_timestamp};
use serde::Deserialize;
use serde_json::{Value, json};
use std::io::{self, BufRead};

#[derive(Deserialize)]
struct Identity {
    external_id: String,
}

#[derive(Deserialize)]
struct Access {
    client_id: String,
    aud: String,
    scope: String,
    sub: String,
    identity: Identity,
    jti: String,
    iat: u64,
    exp: u64,
    #[serde(default, deserialize_with = "reject_confirmation")]
    #[serde(rename = "cnf")]
    _cnf: (),
}

// O perfil só admite Bearer. Uma vinculação de posse exigiria prova adicional.
fn reject_confirmation<'de, D: serde::Deserializer<'de>>(_: D) -> Result<(), D::Error> {
    Err(serde::de::Error::custom("token vinculado"))
}

struct UserInfo {
    cache: JwksCache,
    policy: Validation,
    audience: String,
}

impl UserInfo {
    fn new(public: Jwks, issuer: &str) -> Self {
        let audience = format!("{issuer}/userinfo");
        let mut policy = Validation::new(Algorithm::RS256);
        policy.set_issuer(&[issuer]);
        policy.set_audience(&[&audience]);
        policy.set_required_spec_claims(&["iss", "aud", "sub", "exp", "nbf"]);
        policy.validate_nbf = true;
        policy.leeway = 0;
        Self {
            cache: JwksCache::from_static(public).require_kid(true),
            policy,
            audience,
        }
    }

    async fn subject(&self, token: &str) -> Option<String> {
        let header = decode_header(token).ok()?;
        if header.alg != Algorithm::RS256
            || header.typ.as_deref() != Some("at+jwt")
            || header.kid.as_deref().is_none_or(str::is_empty)
        {
            return None;
        }
        let claims: Access = validate_jwt_generic(token, &self.cache, &self.policy).await.ok()?;
        let now = get_current_timestamp();
        (claims.client_id == "academy"
            && claims.aud == self.audience
            && claims.scope == "openid"
            && !claims.sub.trim().is_empty()
            && claims.identity.external_id == claims.sub
            && !claims.jti.is_empty()
            && claims.iat <= now
            && now < claims.exp)
            .then_some(claims.sub)
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() {
    let mut resource = None;
    for line in io::stdin().lock().lines() {
        let input: Value = serde_json::from_str(&line.unwrap()).unwrap();
        let response = match input["cmd"].as_str().unwrap() {
            "publish" => {
                let public = serde_json::from_value(input["keys"].clone()).unwrap();
                resource = Some(UserInfo::new(public, input["issuer"].as_str().unwrap()));
                json!(true)
            }
            "verify" => match resource
                .as_ref()
                .unwrap()
                .subject(input["token"].as_str().unwrap())
                .await
            {
                Some(sub) => json!({"sub":sub}),
                None => json!({"error":"invalid_token"}),
            },
            _ => panic!("operação desconhecida"),
        };
        println!("{response}");
    }
}

//! Separate Bearer resource. No signing key or client credentials are accepted on this pipe.
use authkestra_resource::jwt::{JwksCache, validate_jwt_generic};
use he4rt_issuer::{Reply, SERVER, configuration, serve};
use jsonwebtoken::{Algorithm, Validation, decode_header, get_current_timestamp};
use reqwest::{Certificate, Client};
use serde::Deserialize;
use serde_json::json;
use sqlx::PgPool;
use std::{env, fs, time::Duration};
use url::Url;

const LEEWAY: u64 = 5;
const INVALID_TOKEN: &str = "invalid_token";

#[derive(Deserialize)]
#[serde(tag = "cmd", rename_all = "snake_case", deny_unknown_fields)]
enum Command {
    Refresh,
    Verify { token: String },
}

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
    #[serde(default, rename = "cnf", deserialize_with = "reject_bound")]
    _cnf: (),
}

fn reject_bound<'de, D: serde::Deserializer<'de>>(_: D) -> Result<(), D::Error> {
    Err(serde::de::Error::custom("Proof of possession required"))
}

struct UserInfo {
    cache: JwksCache,
    policy: Validation,
    audience: String,
    db: PgPool,
}

impl UserInfo {
    fn new(issuer: String, db: PgPool) -> Result<Self, &'static str> {
        let url = env::var("JWKS_URL").unwrap_or_else(|_| format!("{issuer}/jwks.json"));
        if url != format!("{issuer}/jwks.json") {
            return Err("JWKS_URL");
        }
        let destination = Url::parse(&url).map_err(|_| "JWKS_URL")?;
        let mut http = Client::builder()
            .https_only(true)
            .no_proxy()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(Duration::from_secs(4));
        if let Some(path) = env::var_os("TLS_CA") {
            let pem = fs::read(path).map_err(|_| "TLS_CA")?;
            let root = Certificate::from_pem(&pem).map_err(|_| "TLS_CA")?;
            http = http.tls_certs_only([root]);
        }
        if let Some(host) = destination.host_str().filter(|h| h.ends_with(".localhost")) {
            http = http.resolve(host, ([127, 0, 0, 1], destination.port().unwrap_or(443)).into());
        }
        let cache = JwksCache::new(url, Duration::from_secs(20))
            .with_client(http.build().map_err(|_| "JWKS client")?)
            .require_kid(true);
        let audience = format!("{issuer}/userinfo");
        let mut policy = Validation::new(Algorithm::RS256);
        policy.set_issuer(&[&issuer]);
        policy.set_audience(&[&audience]);
        policy.set_required_spec_claims(&["iss", "aud", "sub", "exp", "nbf"]);
        policy.validate_nbf = true;
        policy.leeway = LEEWAY;
        Ok(Self {
            cache,
            policy,
            audience,
            db,
        })
    }

    async fn command(&self, cmd: Command) -> Reply {
        match cmd {
            Command::Refresh => {
                let jwks = self.cache.refresh().await.map_err(|_| SERVER)?;
                let kids: Vec<_> = jwks
                    .keys
                    .into_iter()
                    .filter(|key| {
                        key.kty == "RSA"
                            && key.alg.as_deref() == Some("RS256")
                            && key.is_usable_for_signature_verification()
                    })
                    .filter_map(|key| key.kid)
                    .collect();
                if kids.is_empty() {
                    return Err(SERVER);
                }
                Ok(json!({"ok":true,"kids":kids}))
            }
            Command::Verify { token } => self.verify(&token).await,
        }
    }

    async fn verify(&self, token: &str) -> Reply {
        let header = decode_header(token).map_err(|_| INVALID_TOKEN)?;
        if header.alg != Algorithm::RS256
            || header.typ.as_deref() != Some("at+jwt")
            || header.kid.as_deref().is_none_or(str::is_empty)
        {
            return Err(INVALID_TOKEN);
        }
        // Keys are pre-published. Unknown IDs must not force an outbound request per token.
        let keys = self.cache.get_jwks().await.map_err(|_| SERVER)?;
        if keys.find_key(header.kid.as_deref()).is_none() {
            return Err(INVALID_TOKEN);
        }
        let claims: Access = validate_jwt_generic(token, &self.cache, &self.policy)
            .await
            .map_err(|_| INVALID_TOKEN)?;
        let now = get_current_timestamp();
        if claims.aud != self.audience
            || claims.scope != "openid"
            || claims.sub.is_empty()
            || claims.sub != claims.identity.external_id
            || claims.iat > now + LEEWAY
            || claims.exp <= now.saturating_sub(LEEWAY)
        {
            return Err(INVALID_TOKEN);
        }
        // Grant withdrawal cascades to this allowlist and remains effective after re-consent.
        let active: bool = sqlx::query_scalar(
            "SELECT EXISTS(
                SELECT 1 FROM authkestra.he4rt_access
                JOIN authkestra.he4rt_active_clients USING (client_id)
                JOIN authkestra.he4rt_subjects USING (subject)
                JOIN authkestra.he4rt_active_identities USING (account_id, identity_version)
                WHERE jti=$1 AND subject::text=$2 AND client_id=$3 AND expires_at>now()
                AND authkestra.he4rt_device_active(account_id,device,client_id)
            )",
        )
        .bind(claims.jti)
        .bind(&claims.sub)
        .bind(claims.client_id)
        .fetch_one(&self.db)
        .await
        .map_err(|_| SERVER)?;
        if !active {
            return Err(INVALID_TOKEN);
        }
        Ok(json!({"sub":claims.sub}))
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), &'static str> {
    let (origin, db) = configuration().await?;
    let app = UserInfo::new(origin, db)?;
    serve(async |cmd| app.command(cmd).await)
        .await
        .map_err(|_| "IPC encerrado")
}

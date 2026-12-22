//! The authenticated controller resolves login, prompt/max_age and consent before Authorize.
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use authkestra_engine::{
    TokenManager,
    auth::state::{IDENTITY_ATTR_AUTH_TIME, Identity},
};
use authkestra_op::{OpConfig, handlers::*};
use authkestra_store_sqlx::{SqlxOpStore, SqlxOpStoreTx};
use base64::{
    Engine,
    engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD},
};
use he4rt_issuer::{INVALID, Reply, SERVER, configuration, serve};
use jsonwebtoken::get_current_timestamp;
use serde::Deserialize;
use serde_json::{Value, json};
use sqlx::{PgPool, Postgres};
use url::Url;

const BAD_CLIENT: &str = "invalid_client";
const BAD_GRANT: &str = "invalid_grant";
const ACCESS_TTL: u64 = 300;

#[derive(Deserialize)]
#[serde(tag = "cmd", rename_all = "snake_case", deny_unknown_fields)]
enum Command {
    Init,
    Activate {
        kid: String,
        pem: String,
    },
    Discovery,
    Register {
        client_id: String,
        callback: String,
        secret: String,
    },
    Disable {
        client_id: String,
    },
    Directory {
        user_id: i64,
    },
    Grants {
        user_id: i64,
    },
    Subject {
        user_id: i64,
        create: Option<bool>,
    },
    SessionCheck {
        client_id: String,
        sub: String,
        session: String,
    },
    Revoke {
        user_id: i64,
        client_id: String,
    },
    Authorize {
        user_id: i64,
        identity_version: i64,
        auth_time: i64,
        device: Option<String>,
        attempt: Option<String>,
        data: AuthorizeRequest,
    },
    Token {
        auth: String,
        data: Exchange,
    },
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Exchange {
    grant_type: String,
    code: String,
    redirect_uri: String,
    code_verifier: String,
}

fn valid_id(id: &str) -> bool {
    (1..=128).contains(&id.len()) && id.bytes().all(|c| c.is_ascii_alphanumeric() || b"-._".contains(&c))
}

fn valid_callback(callback: &str) -> bool {
    Url::parse(callback).is_ok_and(|url| {
        url.scheme() == "https"
            && url.has_host()
            && url.username().is_empty()
            && url.password().is_none()
            && url.query().is_none()
            && url.fragment().is_none()
            && callback == url.as_str()
    })
}

// Basic uses form-encoded components. The OP splits Base64 credentials without decoding them.
fn credentials(auth: &str) -> Result<(String, String), &'static str> {
    let (method, encoded) = auth.split_once(' ').ok_or(BAD_CLIENT)?;
    if !method.eq_ignore_ascii_case("basic") {
        return Err(BAD_CLIENT);
    }
    let raw = STANDARD.decode(encoded).map_err(|_| BAD_CLIENT)?;
    let (id, secret) = std::str::from_utf8(&raw)
        .map_err(|_| BAD_CLIENT)?
        .split_once(':')
        .ok_or(BAD_CLIENT)?;
    let decode = |part: &str| {
        if part.contains(['=', '&']) || part.is_empty() {
            return Err(BAD_CLIENT);
        }
        url::form_urlencoded::parse(part.as_bytes())
            .next()
            .map(|(s, _)| s.into_owned())
            .ok_or(BAD_CLIENT)
    };
    let id = decode(id)?;
    let secret = decode(secret)?;
    if !valid_id(&id) || !valid_secret(&secret) {
        return Err(BAD_CLIENT);
    }
    let header = format!("Basic {}", STANDARD.encode(format!("{id}:{secret}")));
    Ok((id, header))
}

fn valid_secret(s: &str) -> bool {
    (32..=128).contains(&s.len()) && s.bytes().all(|c| c.is_ascii_alphanumeric() || b"-_".contains(&c))
}

struct Issuer {
    db: PgPool,
    store: SqlxOpStore<Postgres>,
    config: OpConfig,
    keys: Option<TokenManager>,
}

type Tx = SqlxOpStoreTx<Postgres>;

fn builtin(id: &str) -> bool {
    matches!(id, "academy" | "conf" | "developers")
}

async fn active_subject(tx: &mut Tx, user: i64, expected: Option<i64>) -> Result<String, &'static str> {
    // Serialize proof consumption with suspension and global logout, including within the same second.
    let version: Option<i64> = sqlx::query_scalar(
        "SELECT identity_version FROM authkestra.he4rt_active_identities WHERE account_id=$1 FOR SHARE",
    )
    .bind(user)
    .fetch_optional(tx.as_mut())
    .await
    .map_err(|_| SERVER)?;
    let version = version.ok_or(INVALID)?;
    if expected.is_some_and(|proof| proof != version) {
        return Err(INVALID);
    }
    sqlx::query_scalar(
        "INSERT INTO authkestra.he4rt_subjects (account_id)
        VALUES ($1) ON CONFLICT(account_id) DO UPDATE SET account_id=EXCLUDED.account_id RETURNING subject::text",
    )
    .bind(user)
    .fetch_one(tx.as_mut())
    .await
    .map_err(|_| SERVER)
}

impl Issuer {
    async fn init(&self) -> Reply {
        self.store.migrate().await.map_err(|_| SERVER)?;
        let mut tx = self.store.begin_tx().await.map_err(|_| SERVER)?;
        sqlx::raw_sql(include_str!("../schema.sql"))
            .execute(tx.as_mut())
            .await
            .map_err(|_| SERVER)?;
        let registry: bool = sqlx::query_scalar("SELECT to_regclass('public.identity_clients') IS NOT NULL")
            .fetch_one(tx.as_mut())
            .await
            .map_err(|_| SERVER)?;
        // The standalone fixture can run without Sycorax's registry. Never silently downgrade a pilot.
        let views = if registry {
            "CREATE OR REPLACE VIEW authkestra.he4rt_active_clients AS
            SELECT client_id FROM authkestra.oauth_clients c
            WHERE c.client_id IN ('academy','conf','developers')
               OR EXISTS (SELECT 1 FROM public.identity_clients r
                          WHERE r.client_id=c.client_id AND r.status='active');
            CREATE OR REPLACE VIEW authkestra.he4rt_revoked_devices AS
            SELECT account_id,device FROM public.identity_device_revocations
            WHERE expires_at > extract(epoch FROM now());
            CREATE OR REPLACE FUNCTION authkestra.he4rt_device_active(owner_id bigint, handle text, client text)
            RETURNS boolean LANGUAGE SQL STABLE
            RETURN client NOT IN ('academy','conf','developers') OR (
                handle IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM authkestra.he4rt_revoked_devices WHERE account_id=owner_id AND device=handle
                )
            )"
        } else if std::env::var_os("HE4RT_ID_REGISTRY").is_some() {
            return Err(SERVER);
        } else {
            "CREATE OR REPLACE VIEW authkestra.he4rt_active_clients AS
            SELECT client_id FROM authkestra.oauth_clients;
            CREATE OR REPLACE FUNCTION authkestra.he4rt_device_active(owner_id bigint, handle text, client text)
            RETURNS boolean LANGUAGE SQL STABLE RETURN true"
        };
        sqlx::raw_sql(views).execute(tx.as_mut()).await.map_err(|_| SERVER)?;
        tx.commit().await.map_err(|_| SERVER)?;
        Ok(json!({"ok":true}))
    }

    async fn command(&mut self, cmd: Command) -> Reply {
        match cmd {
            Command::Init => self.init().await,
            Command::Activate { kid, pem } => {
                if !valid_id(&kid) {
                    return Err(INVALID);
                }
                let keys = TokenManager::new_asymmetric(pem.as_bytes(), Some(self.config.issuer.clone()), Some(kid))
                    .map_err(|_| INVALID)?;
                let public = keys.public_jwk().ok_or(SERVER)?;
                self.keys = Some(keys);
                Ok(json!(public))
            }
            Command::Discovery => {
                let mut meta = OidcDiscovery::from_config(&self.config);
                meta.token_endpoint_auth_methods_supported = vec!["client_secret_basic".into()];
                meta.claims_supported
                    .retain(|field| !matches!(field.as_str(), "name" | "email"));
                meta.claims_supported.extend(["nonce".into(), "auth_time".into()]);
                Ok(json!(meta))
            }
            Command::Register {
                client_id,
                callback,
                secret,
            } => self.register(&client_id, &callback, &secret).await,
            Command::Disable { client_id } => {
                sqlx::query("DELETE FROM authkestra.oauth_clients WHERE client_id=$1")
                    .bind(client_id)
                    .execute(&self.db)
                    .await
                    .map_err(|_| SERVER)?;
                Ok(json!({"ok":true}))
            }
            Command::Directory { user_id } => {
                let versions: std::collections::BTreeMap<String, String> = sqlx::query_as::<_, (String, String)>(
                    "SELECT client_id, generation::text FROM authkestra.he4rt_grants
                     JOIN authkestra.he4rt_active_clients USING(client_id)
                     JOIN authkestra.he4rt_subjects USING(subject) WHERE account_id=$1",
                )
                .bind(user_id)
                .fetch_all(&self.db)
                .await
                .map_err(|_| SERVER)?
                .into_iter()
                .collect();
                Ok(json!({"grants":versions.keys().collect::<Vec<_>>(),"versions":versions}))
            }
            Command::Grants { user_id } => {
                let clients: Vec<String> = sqlx::query_scalar(
                    "SELECT client_id FROM authkestra.he4rt_grants
                    JOIN authkestra.he4rt_active_clients USING(client_id)
                    JOIN authkestra.he4rt_subjects USING(subject) WHERE account_id=$1 ORDER BY client_id",
                )
                .bind(user_id)
                .fetch_all(&self.db)
                .await
                .map_err(|_| SERVER)?;
                Ok(json!({"clients":clients}))
            }
            Command::Revoke { user_id, client_id } => self.revoke(user_id, &client_id).await,
            Command::Subject {
                user_id,
                create: Some(false),
            } => {
                let sub: Option<String> = sqlx::query_scalar(
                    "SELECT subject::text FROM authkestra.he4rt_subjects
                     JOIN authkestra.he4rt_active_identities USING (account_id)
                     WHERE account_id=$1",
                )
                .bind(user_id)
                .fetch_optional(&self.db)
                .await
                .map_err(|_| SERVER)?;
                Ok(json!({"sub":sub}))
            }
            Command::Subject { user_id, .. } => {
                let mut tx = self.store.begin_tx().await.map_err(|_| SERVER)?;
                let sub = active_subject(&mut tx, user_id, None).await?;
                tx.commit().await.map_err(|_| SERVER)?;
                Ok(json!({"sub":sub}))
            }
            Command::SessionCheck {
                client_id,
                sub,
                session,
            } => self.check_session(&client_id, &sub, &session).await,
            Command::Authorize {
                user_id,
                identity_version,
                auth_time,
                device,
                attempt,
                data,
            } => {
                self.authorize(user_id, identity_version, auth_time, device, attempt, data)
                    .await
            }
            Command::Token { auth, data } => self.token(&auth, data).await,
        }
    }

    async fn check_session(&self, id: &str, sub: &str, session: &str) -> Reply {
        if !builtin(id) {
            return Err(BAD_CLIENT);
        }
        let active: bool = sqlx::query_scalar(
            "SELECT EXISTS(
                SELECT 1 FROM authkestra.he4rt_sessions p
                JOIN authkestra.he4rt_subjects s USING (subject)
                JOIN authkestra.he4rt_active_identities u USING (account_id, identity_version)
                WHERE p.id=$1::uuid AND p.subject::text=$2 AND p.client_id=$3 AND p.expires_at>now()
                AND authkestra.he4rt_device_active(s.account_id,p.device,p.client_id)
            )",
        )
        .bind(session)
        .bind(sub)
        .bind(id)
        .fetch_one(&self.db)
        .await
        .map_err(|_| SERVER)?;
        Ok(json!({"active":active}))
    }

    async fn register(&self, id: &str, callback: &str, secret: &str) -> Reply {
        if !valid_id(id) || !valid_callback(callback) || !valid_secret(secret) {
            return Err(INVALID);
        }
        let mut tx = self.store.begin_tx().await.map_err(|_| SERVER)?;
        let old: Option<(String, Value)> = sqlx::query_as(
            "SELECT client_secret_hash, redirect_uris
            FROM authkestra.oauth_clients WHERE client_id=$1 FOR UPDATE",
        )
        .bind(id)
        .fetch_optional(tx.as_mut())
        .await
        .map_err(|_| SERVER)?;
        let argon = Argon2::default();
        if let Some((hash, uris)) = old {
            if uris == json!([callback])
                && PasswordHash::new(&hash).is_ok_and(|h| argon.verify_password(secret.as_bytes(), &h).is_ok())
            {
                return Ok(json!({"ok":true}));
            }
            // A change of recipient or secret invalidates its old grants, codes and access.
            sqlx::query("DELETE FROM authkestra.oauth_clients WHERE client_id=$1")
                .bind(id)
                .execute(tx.as_mut())
                .await
                .map_err(|_| SERVER)?;
        }
        let hash = argon.hash_password(secret.as_bytes()).map_err(|_| SERVER)?.to_string();
        sqlx::query(
            r#"INSERT INTO authkestra.oauth_clients
            (client_id,client_secret_hash,redirect_uris,grant_types,scopes,allowed_audiences,token_endpoint_auth_method)
            VALUES ($1, $2, $3, '["authorization_code"]', '["openid"]', $4, '"client_secret_basic"')"#,
        )
        .bind(id)
        .bind(hash)
        .bind(json!([callback]))
        .bind(json!([self.config.userinfo_endpoint()]))
        .execute(tx.as_mut())
        .await
        .map_err(|_| SERVER)?;
        tx.commit().await.map_err(|_| SERVER)?;
        Ok(json!({"ok":true}))
    }

    async fn revoke(&self, user: i64, id: &str) -> Reply {
        if std::env::var_os("HE4RT_ID_ATTEMPTS").is_some() {
            return Err(INVALID);
        }
        sqlx::query("SELECT authkestra.he4rt_withdraw($1,$2,NULL)")
            .bind(user)
            .bind(id)
            .execute(&self.db)
            .await
            .map_err(|_| SERVER)?;
        Ok(json!({"ok":true}))
    }

    // Serialize revocation/client changes against code issuance and redemption, including in other processes.
    async fn client(&self, id: &str, callback: &str) -> Result<Tx, &'static str> {
        let mut tx = self.store.begin_tx().await.map_err(|_| SERVER)?;
        let registered: Option<Value> = sqlx::query_scalar(
            "SELECT redirect_uris FROM authkestra.oauth_clients c
                JOIN authkestra.he4rt_active_clients USING(client_id)
                WHERE client_id=$1 FOR SHARE OF c",
        )
        .bind(id)
        .fetch_optional(tx.as_mut())
        .await
        .map_err(|_| SERVER)?;
        if registered.ok_or(BAD_CLIENT)? != json!([callback]) {
            return Err(BAD_GRANT);
        }
        Ok(tx)
    }

    async fn authorize(
        &self,
        user: i64,
        version: i64,
        time: i64,
        device: Option<String>,
        attempt: Option<String>,
        req: AuthorizeRequest,
    ) -> Reply {
        if user <= 0
            || time <= 0
            || time as u64 > get_current_timestamp() + 5
            || req.scope != "openid"
            || req.response_type != "code"
            || req.prompt.is_some()
            || req.max_age.is_some()
            || req.nonce.as_deref().is_none_or(str::is_empty)
            || req.state.as_deref().is_none_or(str::is_empty)
            || req.code_challenge_method.as_deref() != Some("S256")
            || !URL_SAFE_NO_PAD
                .decode(req.code_challenge.as_deref().unwrap_or_default())
                .is_ok_and(|v| v.len() == 32)
        {
            return Err(INVALID);
        }
        let mut tx = self.client(&req.client_id, &req.redirect_uri).await?;
        let subject = active_subject(&mut tx, user, Some(version)).await?;
        if let Some(flow) = attempt {
            let consumed = sqlx::query(
                "DELETE FROM public.identity_attempts WHERE flow=$1 AND account=$2
                AND client_id=$3 AND stage='issuing' AND expires>extract(epoch FROM clock_timestamp())",
            )
            .bind(flow)
            .bind(user)
            .bind(&req.client_id)
            .execute(tx.as_mut())
            .await
            .map_err(|_| SERVER)?;
            if consumed.rows_affected() != 1 {
                return Err(INVALID);
            }
            sqlx::query("DELETE FROM public.identity_withdrawals WHERE account=$1 AND client_id=$2")
                .bind(user)
                .bind(&req.client_id)
                .execute(tx.as_mut())
                .await
                .map_err(|_| SERVER)?;
        } else if std::env::var_os("HE4RT_ID_ATTEMPTS").is_some() {
            return Err(INVALID);
        }
        let device = device.filter(|_| builtin(&req.client_id));
        if builtin(&req.client_id) {
            if device.as_ref().is_some_and(|id| {
                id.len() != 64 || !id.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
            }) {
                return Err(INVALID);
            }
            let active: bool = sqlx::query_scalar("SELECT authkestra.he4rt_device_active($1,$2,$3)")
                .bind(user)
                .bind(&device)
                .bind(&req.client_id)
                .fetch_one(tx.as_mut())
                .await
                .map_err(|_| SERVER)?;
            if !active {
                return Err(INVALID);
            }
        }
        sqlx::query(
            "INSERT INTO authkestra.he4rt_grants(subject, client_id) VALUES ($1::uuid,$2)
            ON CONFLICT DO NOTHING",
        )
        .bind(&subject)
        .bind(&req.client_id)
        .execute(tx.as_mut())
        .await
        .map_err(|_| SERVER)?;
        let identity = Identity {
            provider_id: "local".into(),
            external_id: subject,
            username: None,
            email: None,
            attributes: [(IDENTITY_ATTR_AUTH_TIME.to_string(), time.to_string())].into(),
        };
        let AuthorizeOutcome::Redirect(location) = handle_authorize(req, identity, &self.config, &mut tx).await else {
            return Err(INVALID);
        };
        let url = Url::parse(&location).map_err(|_| INVALID)?;
        let (_, code) = url
            .query_pairs()
            .find(|(k, v)| k == "code" && !v.is_empty())
            .ok_or(INVALID)?;
        sqlx::query("INSERT INTO authkestra.he4rt_code_versions(code,identity_version,device) VALUES ($1,$2,$3)")
            .bind(code.as_ref())
            .bind(version)
            .bind(device)
            .execute(tx.as_mut())
            .await
            .map_err(|_| SERVER)?;
        sqlx::query("DELETE FROM authkestra.oauth_codes WHERE expires_at<now()")
            .execute(tx.as_mut())
            .await
            .map_err(|_| SERVER)?;
        tx.commit().await.map_err(|_| SERVER)?;
        Ok(json!({"location":location}))
    }

    async fn token(&self, auth: &str, data: Exchange) -> Reply {
        let keys = self.keys.as_ref().ok_or(SERVER)?;
        let (id, header) = credentials(auth)?;
        if data.grant_type != "authorization_code" {
            return Err("unsupported_grant_type");
        }
        if !(43..=128).contains(&data.code_verifier.len())
            || !data
                .code_verifier
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"-._~".contains(&b))
        {
            return Err(BAD_GRANT);
        }
        let mut tx = self.client(&id, &data.redirect_uri).await?;
        let mut req = TokenRequest::new(data.grant_type);
        req.redirect_uri = Some(data.redirect_uri);
        req.code = Some(data.code.clone());
        req.code_verifier = Some(data.code_verifier);
        match handle_token(req, Some(&header), &self.config, &mut tx, keys).await {
            Ok(tokens) => {
                let claims = keys
                    .validate_token(&tokens.access_token, Some(&self.config.userinfo_endpoint()))
                    .map_err(|_| SERVER)?;
                if claims.extra["client_id"] != id || tokens.id_token.is_none() {
                    return Err(SERVER);
                }
                // A code must belong to the current generation even if the account has been reactivated.
                let binding: Option<(i64, Option<String>)> = sqlx::query_as(
                    "SELECT u.identity_version,c.device FROM authkestra.he4rt_code_versions c
                    JOIN authkestra.he4rt_active_identities u USING (identity_version)
                    JOIN authkestra.he4rt_subjects s USING (account_id)
                    WHERE c.code=$1 AND s.subject=$2::uuid
                    AND authkestra.he4rt_device_active(s.account_id,c.device,$3) FOR SHARE OF u",
                )
                .bind(data.code)
                .bind(&claims.sub)
                .bind(&id)
                .fetch_optional(tx.as_mut())
                .await
                .map_err(|_| SERVER)?;
                let Some((version, device)) = binding else {
                    tx.commit().await.map_err(|_| SERVER)?;
                    return Err(BAD_GRANT);
                };
                sqlx::query("DELETE FROM authkestra.he4rt_access WHERE expires_at<now()")
                    .execute(tx.as_mut())
                    .await
                    .map_err(|_| SERVER)?;
                sqlx::query(
                    "INSERT INTO authkestra.he4rt_access (jti,subject,client_id,expires_at,identity_version,device)
                    VALUES ($1, $2::uuid, $3, to_timestamp($4), $5, $6)",
                )
                .bind(claims.jti.ok_or(SERVER)?)
                .bind(&claims.sub)
                .bind(&id)
                .bind(claims.exp as f64)
                .bind(version)
                .bind(&device)
                .execute(tx.as_mut())
                .await
                .map_err(|_| SERVER)?;
                let mut response = json!(tokens);
                if builtin(&id) {
                    sqlx::query("DELETE FROM authkestra.he4rt_sessions WHERE expires_at<=now()")
                        .execute(tx.as_mut())
                        .await
                        .map_err(|_| SERVER)?;
                    let session: String = sqlx::query_scalar(
                        "INSERT INTO authkestra.he4rt_sessions(subject,client_id,identity_version,device,expires_at)
                        VALUES ($1::uuid,$2,$3,$4,now()+interval '2 hours') RETURNING id::text",
                    )
                    .bind(claims.sub)
                    .bind(id)
                    .bind(version)
                    .bind(device)
                    .fetch_one(tx.as_mut())
                    .await
                    .map_err(|_| SERVER)?;
                    response["he4rt_session"] = json!(session);
                }
                tx.commit().await.map_err(|_| SERVER)?;
                Ok(response)
            }
            Err(error) => {
                // Preserve the OP's one-use policy on an invalid verifier.
                tx.commit().await.map_err(|_| SERVER)?;
                Ok(json!({"error":error.error}))
            }
        }
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), &'static str> {
    let (issuer, db) = configuration().await?;
    let config = OpConfig {
        issuer,
        scopes_supported: vec!["openid".into()],
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: 60,
        access_token_ttl_secs: ACCESS_TTL,
        device_code_ttl_secs: 600,
        token_exchange_enabled: false,
    };
    let mut app = Issuer {
        store: SqlxOpStore::new(db.clone()),
        db,
        config,
        keys: None,
    };
    serve(async |cmd| app.command(cmd).await)
        .await
        .map_err(|_| "IPC encerrado")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encoded_and_literal_credentials_reach_the_same_registration() {
        let secret = "-_".repeat(20);
        let raw = format!("Basic {}", STANDARD.encode(format!("an_app:{secret}")));
        let encoded = format!("Basic {}", STANDARD.encode(format!("an%5Fapp:{}", "%2D%5F".repeat(20))));
        assert_eq!(credentials(&encoded), Ok(("an_app".to_string(), raw.clone())));
        assert_eq!(credentials(&raw), credentials(&encoded));
    }

    #[test]
    fn reject_ambiguous_or_missing_client_credentials() {
        for body in ["", ":secret", "a:b:c", "c:&", "a:::%3A", "client:short"] {
            assert_eq!(
                credentials(&format!("Basic {}", STANDARD.encode(body))),
                Err(BAD_CLIENT)
            );
        }
        assert_eq!(credentials("Bearer abc"), Err(BAD_CLIENT));
    }

    #[test]
    fn registration_requires_a_canonical_https_callback() {
        assert!(valid_callback("https://academy.he4rt.localhost:19101/callback"));
        for url in [
            "http://client.test/",
            "https://client.test/cb#frag",
            "https://u:p@client.test/cb",
            "https://client.test/cb?x=1",
            "https://client.test/../cb",
        ] {
            assert!(!valid_callback(url));
        }
    }

    #[test]
    fn do_not_accept_a_second_authentication_mechanism_at_token_exchange() {
        let result = serde_json::from_value::<Exchange>(json!({
            "grant_type":"authorization_code","code":"code","redirect_uri":"https://client.test/",
            "code_verifier":"unused","client_secret":"unused"
        }));
        assert!(result.is_err());
    }
}

//! OpenID Connect provider. Authkestra owns the protocol, and this module owns storage, keys and account checks.
mod keys;
mod store;

use std::collections::{BTreeMap, HashSet};

use accounts::User;
use authkestra_engine::auth::state::{IDENTITY_ATTR_AUTH_TIME, Identity};
use authkestra_engine::token::jwk::Jwk;
use authkestra_op::OpConfig;
use authkestra_op::handlers::{AuthorizeOutcome, AuthorizeRequest, OidcDiscovery, TokenRequest};
use authkestra_op::handlers::{handle_authorize, handle_token};
use base64::prelude::{BASE64_STANDARD, Engine};
use jsonwebtoken::{Algorithm, Validation, decode, decode_header};
use laravel::auth::MustVerifyEmail;
use laravel::db;
use laravel::model::{create, update};
use laravel::str;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::authorization::{Application, Authorization};
use crate::{Client, Code, Grant, Scopes, Subject, Token, now};
pub use keys::jwks;
pub(crate) use keys::{rotate, status};
use store::{Binding, Store};

const CODE_SECONDS: i64 = 60;
const TOKEN_SECONDS: i64 = 300;
const LEEWAY: u64 = 5;

pub fn origin() -> String {
    laravel::config().app.url.trim_end_matches('/').to_owned()
}

fn config() -> OpConfig {
    OpConfig {
        issuer: origin(),
        scopes_supported: Scopes::SUPPORTED.map(Into::into).to_vec(),
        response_types_supported: vec!["code".into()],
        grant_types_supported: vec!["authorization_code".into()],
        id_token_signing_alg: "RS256".into(),
        authorization_code_ttl_secs: CODE_SECONDS,
        access_token_ttl_secs: TOKEN_SECONDS as u64,
        device_code_ttl_secs: 0,
        token_exchange_enabled: false,
    }
}

pub fn discovery() -> Value {
    let mut metadata = OidcDiscovery::from_config(&config());
    metadata.token_endpoint_auth_methods_supported = vec!["client_secret_basic".into()];
    metadata
        .claims_supported
        .extend(["email_verified", "nonce", "auth_time"].map(Into::into));
    json!(metadata)
}

/// Lock the account and confirm it still accepts what was proven at `identity_version`.
async fn lock_account(account: u64, identity_version: i64) -> laravel::Result<bool> {
    let user = db::table("users").lock_for_update().find::<User>(account).await?;
    Ok(user.is_some_and(|user| user.suspended_at.is_none() && user.identity_version == identity_version))
}

/// Lock an active registration so a review or a new secret waits for this exchange, and the reverse.
async fn active_client(client_id: &str) -> laravel::Result<Option<Client>> {
    Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq("active"))
        .shared_lock()
        .first()
        .await
}

/// The identifier that applications receive for this account, created on first use.
pub async fn ensure_subject(account: u64) -> laravel::Result<String> {
    let subject = Subject::first_or_create(
        Subject::account.eq(account),
        create!(Subject {
            account,
            subject: str::uuid().to_string()
        }),
    )
    .await?;
    Ok(subject.subject)
}

pub(crate) struct Approval<'a> {
    pub user: &'a User,
    pub auth_time: i64,
    pub application: &'a Application,
    pub request: &'a Authorization,
    /// What the application receives, which can be less than it requested.
    pub scopes: Scopes,
}

/// Issue a code inside the transaction that spends the browser's attempt. Refusals roll both back.
pub(crate) async fn issue(approval: Approval<'_>) -> laravel::Result<String> {
    let Approval {
        user,
        auth_time,
        application,
        request,
        scopes,
    } = approval;
    let client = active_client(&request.client_id).await?;
    laravel::abort_unless(
        client.is_some_and(|client| client.callback == application.callback),
        400,
    )?;
    laravel::abort_unless(lock_account(user.id, user.identity_version).await?, 400)?;

    let subject = ensure_subject(user.id).await?;
    let mut grant = Grant::first_or_create(
        Grant::account.eq(user.id) & Grant::client_id.eq(&request.client_id),
        create!(Grant {
            account: user.id,
            client_id: &request.client_id,
            generation: str::uuid().to_string()
        }),
    )
    .await?;
    let allowed = grant.shared().union(scopes);
    if allowed != grant.shared() {
        update!(grant {
            scopes: allowed.to_string()
        })
        .await?;
    }
    Code::query().filter(Code::expires.le(now())).delete().await?;

    // The tokens carry only the subject. An application reads the shared data from `userinfo`.
    let identity = Identity {
        provider_id: "local".into(),
        external_id: subject,
        username: None,
        email: None,
        attributes: [(IDENTITY_ATTR_AUTH_TIME.to_string(), auth_time.to_string())].into(),
    };
    let mut parameters: AuthorizeRequest = serde_json::from_value(json!({
        "client_id": request.client_id, "redirect_uri": application.callback,
        "scope": scopes.to_string(), "response_type": "code", "state": request.state, "nonce": request.nonce,
        "code_challenge": request.code_challenge, "code_challenge_method": "S256",
    }))?;
    // The panel already resolved login, freshness and consent.
    parameters.prompt = None;
    parameters.max_age = None;
    let binding = Binding {
        grant_id: grant.id,
        identity_version: user.identity_version,
    };
    let mut store = Store::new(&request.client_id, None, &application.callback, Some(binding));
    match handle_authorize(parameters, identity, &config(), &mut store).await {
        AuthorizeOutcome::Redirect(location) if has_code(&location) => Ok(location),
        _ => Err(laravel::Error::msg("O emissor recusou uma autorização já validada")),
    }
}

fn has_code(location: &str) -> bool {
    url::Url::parse(location).is_ok_and(|url| url.query_pairs().any(|(key, value)| key == "code" && !value.is_empty()))
}

// Basic carries form-encoded components, but the engine splits the credentials without decoding them.
fn credentials(header: &str) -> Option<(String, String)> {
    let (method, encoded) = header.split_once(' ')?;
    if !method.eq_ignore_ascii_case("basic") {
        return None;
    }
    let decoded = String::from_utf8(BASE64_STANDARD.decode(encoded).ok()?).ok()?;
    let (id, secret) = decoded.split_once(':')?;
    let decode = |part: &str| {
        if part.is_empty() || part.contains(['=', '&']) {
            return None;
        }
        url::form_urlencoded::parse(part.as_bytes())
            .next()
            .map(|(value, _)| value.into_owned())
    };
    let (id, secret) = (decode(id)?, decode(secret)?);
    let safe = |value: &str| value.bytes().all(|c| c.is_ascii_alphanumeric() || b"-._".contains(&c));
    ((1..=128).contains(&id.len()) && (32..=128).contains(&secret.len()) && safe(&id) && safe(&secret))
        .then_some((id, secret))
}

pub type Refusal = &'static str;

/// Exchange a code for tokens. The inner error is an OAuth error code.
pub async fn token(header: &str, fields: &BTreeMap<String, String>) -> laravel::Result<Result<Value, Refusal>> {
    let Some((client_id, secret)) = credentials(header) else {
        return Ok(Err("invalid_client"));
    };
    let field = |name: &str| fields.get(name).map(String::as_str).unwrap_or_default();
    let known = HashSet::from(["grant_type", "code", "redirect_uri", "code_verifier"]);
    let malformed = fields.len() != known.len() || fields.keys().any(|name| !known.contains(name.as_str()));
    let verifier = field("code_verifier");
    let valid_verifier = (43..=128).contains(&verifier.len())
        && verifier
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"-._~".contains(&c));

    let signer = keys::signer().await?;
    let config = config();
    db::transaction(async |_| {
        let Some(client) = active_client(&client_id).await? else {
            return Ok(Err("invalid_client"));
        };
        let mut request = TokenRequest::new(field("grant_type").into());
        request.redirect_uri = Some(field("redirect_uri").into());
        request.code = Some(field("code").into());
        request.code_verifier = Some(verifier.into());
        let mut store = Store::new(&client_id, client.secret_hash, &client.callback, None);
        // Authenticate before judging the request, so only the client learns why it failed.
        if malformed || (field("grant_type") == "authorization_code" && !valid_verifier) {
            let authentic = store.verify_secret(&secret);
            return Ok(Err(match (authentic, malformed) {
                (false, _) => "invalid_client",
                (true, true) => "invalid_request",
                (true, false) => "invalid_grant",
            }));
        }
        let basic = format!("Basic {}", BASE64_STANDARD.encode(format!("{client_id}:{secret}")));
        // Commit after a refusal too: a code presented with a wrong verifier stays spent.
        let tokens = match handle_token(request, Some(&basic), &config, &mut store, &signer).await {
            Ok(tokens) => tokens,
            Err(refusal) => {
                return match refusal.error.as_str() {
                    "invalid_client" => Ok(Err("invalid_client")),
                    "invalid_grant" => Ok(Err("invalid_grant")),
                    "unsupported_grant_type" => Ok(Err("unsupported_grant_type")),
                    "server_error" => Err(laravel::Error::msg("O emissor falhou ao trocar o código")),
                    _ => Ok(Err("invalid_request")),
                };
            }
        };
        let binding = store
            .binding
            .ok_or_else(|| laravel::Error::msg("Código sem autorização"))?;
        let jti = signer
            .validate_token(&tokens.access_token, Some(&config.userinfo_endpoint()))
            .ok()
            .and_then(|claims| claims.jti)
            .ok_or_else(|| laravel::Error::msg("Token emitido sem identificador"))?;
        Token::query().filter(Token::expires.le(now())).delete().await?;
        create!(Token {
            jti,
            grant_id: binding.grant_id,
            identity_version: binding.identity_version,
            expires: now() + TOKEN_SECONDS
        })
        .await?;
        Ok(Ok(json!(tokens)))
    })
    .await
}

#[derive(Deserialize)]
struct Access {
    client_id: String,
    aud: String,
    scope: String,
    sub: String,
    jti: String,
    iat: i64,
    // A token bound to a proof of possession is not a Bearer token.
    cnf: Option<Value>,
}

async fn claims(token: &str) -> laravel::Result<Option<Access>> {
    let Ok(header) = decode_header(token) else {
        return Ok(None);
    };
    if header.alg != Algorithm::RS256 || header.typ.as_deref() != Some("at+jwt") {
        return Ok(None);
    }
    let Some(key) = keys::find(&header.kid.unwrap_or_default()).await? else {
        return Ok(None);
    };
    let key = serde_json::from_str::<Jwk>(&key.jwk)?
        .to_decoding_key()
        .map_err(|_| laravel::Error::msg("Chave pública inválida"))?;
    let audience = config().userinfo_endpoint();
    let mut policy = Validation::new(Algorithm::RS256);
    policy.set_issuer(&[origin()]);
    policy.set_audience(&[&audience]);
    policy.set_required_spec_claims(&["iss", "aud", "sub", "exp", "nbf"]);
    policy.validate_nbf = true;
    policy.leeway = LEEWAY;
    Ok(decode::<Access>(token, &key, &policy)
        .ok()
        .map(|data| data.claims)
        .filter(|claims| {
            claims.aud == audience
                && Scopes::parse(&claims.scope).is_some()
                && claims.cnf.is_none()
                && claims.iat <= now() + LEEWAY as i64
        }))
}

/// What `userinfo` tells an application about a member.
#[derive(Serialize)]
pub struct Member {
    pub sub: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(flatten)]
    pub address: Option<Address>,
}

#[derive(Serialize)]
pub struct Address {
    pub email: String,
    pub email_verified: bool,
}

/// The member behind an access token, or nothing when the token or its grant is no longer valid.
pub async fn userinfo(token: &str) -> laravel::Result<Option<Member>> {
    let Some(claims) = claims(token).await? else {
        return Ok(None);
    };
    let Some(issued) = Token::query()
        .filter(Token::jti.eq(&claims.jti) & Token::expires.gt(now()))
        .first()
        .await?
    else {
        return Ok(None);
    };
    let Some(grant) = Grant::find(issued.grant_id).await? else {
        return Ok(None);
    };
    let Some(account) = User::query()
        .filter(User::id.eq(grant.account) & User::suspended_at.is_null())
        .filter(User::identity_version.eq(issued.identity_version))
        .first()
        .await?
    else {
        return Ok(None);
    };
    let subject = crate::queries::subject(grant.account).await?;
    let valid = grant.client_id == claims.client_id
        && subject.as_ref() == Some(&claims.sub)
        && crate::queries::active(&claims.client_id).await?.is_some();
    let shared = Scopes::parse(&claims.scope)
        .unwrap_or_default()
        .intersection(grant.shared());
    let shares_email = shared.email && account.has_verified_email();
    Ok(valid.then(|| Member {
        sub: claims.sub,
        address: shares_email.then_some(Address {
            email: account.email,
            email_verified: true,
        }),
        name: shared.profile.then_some(account.name),
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn basic(value: &str) -> Option<(String, String)> {
        credentials(&format!("Basic {}", BASE64_STANDARD.encode(value)))
    }

    #[test]
    fn encoded_and_literal_credentials_reach_the_same_registration() {
        let secret = "-_".repeat(20);
        let expected = Some(("an_app".to_string(), secret.clone()));
        assert_eq!(basic(&format!("an_app:{secret}")), expected);
        assert_eq!(basic(&format!("an%5Fapp:{}", "%2D%5F".repeat(20))), expected);
    }

    #[test]
    fn ambiguous_or_missing_credentials_are_refused() {
        for value in ["", ":secret", "a:b:c", "c:&", "a:::%3A", "client:short"] {
            assert_eq!(basic(value), None, "{value}");
        }
        assert_eq!(credentials("Bearer abc"), None);
    }
}

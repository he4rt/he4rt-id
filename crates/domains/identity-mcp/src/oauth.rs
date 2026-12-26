use std::collections::BTreeMap;

use accounts::User;
use base64::{Engine, prelude::BASE64_URL_SAFE_NO_PAD};
use laravel::{auth::Authorizable, crypt, model::create};
use serde::{Deserialize, Serialize};
use url::Url;

use crate::{hash, models::Grant, now, random, resource};

pub type Fields = BTreeMap<String, String>;

pub fn fields(raw: &[u8]) -> Option<Fields> {
    if raw.len() > 16384 {
        return None;
    }
    let mut data = Fields::new();
    for (key, value) in url::form_urlencoded::parse(raw) {
        if data.insert(key.into_owned(), value.into_owned()).is_some() {
            return None;
        }
    }
    Some(data)
}

#[derive(Deserialize)]
pub struct Registration {
    client_name: Option<String>,
    redirect_uris: Vec<String>,
    token_endpoint_auth_method: Option<String>,
    response_types: Option<Vec<String>>,
    grant_types: Option<Vec<String>>,
    scope: Option<String>,
}

// An authenticated registration document keeps anonymous registrations out of the database.
#[derive(Serialize, Deserialize)]
struct RegisteredAgent {
    mcp_agent: String,
    callbacks: Vec<String>,
    audience: String,
}

fn valid_callback(value: &str) -> bool {
    let Ok(url) = Url::parse(value) else {
        return false;
    };
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    value.len() <= 512
        && url.has_host()
        && url.username().is_empty()
        && url.password().is_none()
        && url.fragment().is_none()
        && url.query().is_none()
        && (url.scheme() == "https" || (url.scheme() == "http" && local))
        && url.as_str() == value
        && url.origin().ascii_serialization() != identity::issuer::origin()
}

impl Registration {
    pub fn register(self) -> laravel::Result<Result<serde_json::Value, &'static str>> {
        let name = self.client_name.as_deref().unwrap_or("Agente MCP").trim();
        if name.is_empty()
            || name.len() > 100
            || name.chars().any(|c| c.is_control())
            || self.token_endpoint_auth_method.as_deref().is_some_and(|v| v != "none")
            || self.response_types.is_some_and(|v| v != ["code"])
            || self.grant_types.is_some_and(|v| {
                !v.iter().any(|t| t == "authorization_code")
                    || v.iter()
                        .any(|t| !matches!(t.as_str(), "authorization_code" | "refresh_token"))
            })
            || self.scope.as_deref().is_some_and(|s| s != "mcp")
        {
            return Ok(Err("invalid_client_metadata"));
        }
        if !(1..=4).contains(&self.redirect_uris.len()) || !self.redirect_uris.iter().all(|s| valid_callback(s)) {
            return Ok(Err("invalid_redirect_uri"));
        }
        let agent = RegisteredAgent {
            mcp_agent: name.to_owned(),
            callbacks: self.redirect_uris,
            audience: resource(),
        };
        let id = BASE64_URL_SAFE_NO_PAD.encode(crypt::encrypt(&agent)?);
        Ok(Ok(serde_json::json!({
            "client_id":id, "client_name":name,"redirect_uris":agent.callbacks,
            "token_endpoint_auth_method":"none", "response_types":["code"],
            "grant_types":["authorization_code","refresh_token"],"scope":"mcp"
        })))
    }
}

#[derive(Serialize, Deserialize)]
pub struct Consent {
    pub agent: String,
    pub redirect_uri: String,
    pub flow: String,
    user_id: u64,
    client_hash: String,
    challenge: String,
    state: Option<String>,
    expires: i64,
}

pub fn consent(user: &User, fields: &Fields) -> Option<Consent> {
    let client_id = fields.get("client_id")?;
    let sealed = String::from_utf8(BASE64_URL_SAFE_NO_PAD.decode(client_id).ok()?).ok()?;
    let agent: RegisteredAgent = crypt::decrypt(&sealed).ok()?;
    let redirect_uri = fields.get("redirect_uri")?;
    let challenge = fields.get("code_challenge")?;
    if agent.audience != resource()
        || !agent.callbacks.contains(redirect_uri)
        || fields.get("response_type")? != "code"
        || fields.get("code_challenge_method")? != "S256"
        || fields.get("resource")? != &resource()
        || fields.get("scope").is_some_and(|v| v != "mcp")
        || BASE64_URL_SAFE_NO_PAD.decode(challenge).ok()?.len() != 32
        || fields.get("state").is_some_and(|s| s.len() > 1024)
    {
        return None;
    }
    Some(Consent {
        agent: agent.mcp_agent,
        redirect_uri: redirect_uri.clone(),
        flow: random(),
        user_id: user.id,
        client_hash: hash(client_id),
        challenge: challenge.clone(),
        state: fields.get("state").cloned(),
        expires: now() + 600,
    })
}

impl Consent {
    pub async fn decide(
        self,
        user: &User,
        flow: &str,
        allow: bool,
        edit_apps: bool,
        revoke_connections: bool,
    ) -> laravel::Result<Option<String>> {
        user.authorize(identity::ClientPolicy::connections, ()).await?;
        if self.user_id != user.id || self.flow != flow || self.expires <= now() {
            return Ok(None);
        }
        let mut url = Url::parse(&self.redirect_uri)?;
        if allow {
            let code = random();
            create!(Grant {
                user_id: user.id,
                identity_version: user.identity_version,
                agent: self.agent,
                client_hash: self.client_hash,
                redirect_uri: self.redirect_uri,
                resource: resource(),
                edit_apps,
                revoke_connections,
                flow: self.flow,
                code_hash: hash(&code),
                challenge: self.challenge,
                access_until: 0,
                expires: now() + 60
            })
            .await?;
            url.query_pairs_mut().append_pair("code", &code);
        } else {
            url.query_pairs_mut().append_pair("error", "access_denied");
        }
        if let Some(state) = self.state {
            url.query_pairs_mut().append_pair("state", &state);
        }
        Ok(Some(url.into()))
    }
}

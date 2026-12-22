use crate::{Attempt, Withdrawal, actions, queries};
use accounts::User;
use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use laravel::model::create;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use url::Url;

#[derive(Serialize, Deserialize)]
pub struct Authorization {
    pub client_id: String,
    pub redirect_uri: String,
    pub state: String,
    pub nonce: String,
    pub code_challenge: String,
    pub prompt: Option<String>,
    pub max_age: Option<i64>,
}

pub struct Application {
    pub name: String,
    pub callback: String,
    pub internal: bool,
}

pub async fn application(id: &str) -> laravel::Result<Option<Application>> {
    if let Some(product) = integration_he4rt::products().into_iter().find(|p| p.id == id) {
        return Ok(Some(Application {
            name: product.name,
            callback: product.callback,
            internal: true,
        }));
    }
    Ok(queries::active(id).await?.map(|client| Application {
        name: client.name,
        callback: client.callback,
        internal: false,
    }))
}

pub enum Invalid {
    Unsafe,
    Redirect(String),
}

fn failure(callback: &str, state: &str, reason: &str) -> String {
    let mut url = Url::parse(callback).expect("validated HTTPS callback");
    url.query_pairs_mut().append_pair("error", reason);
    if !state.is_empty() {
        url.query_pairs_mut().append_pair("state", state);
    }
    url.into()
}

pub fn parse(mut fields: BTreeMap<String, String>, app: &Application) -> Result<Authorization, Invalid> {
    let mut take = |key: &str| fields.remove(key).unwrap_or_default();
    let client_id = take("client_id");
    let redirect_uri = take("redirect_uri");
    let state = take("state");
    let nonce = take("nonce");
    let code_challenge = take("code_challenge");
    let method = take("code_challenge_method");
    let response_type = take("response_type");
    let scope = take("scope");
    if client_id.is_empty() || redirect_uri != app.callback {
        return Err(Invalid::Unsafe);
    }
    let prompt = fields.remove("prompt");
    let max_age = fields.remove("max_age");
    let error = |reason| Invalid::Redirect(failure(&redirect_uri, &state, reason));
    if fields
        .keys()
        .any(|k| !matches!(k.as_str(), "display" | "ui_locales" | "claims_locales" | "acr_values"))
    {
        return Err(error("invalid_request"));
    }
    if scope != "openid" {
        return Err(error("invalid_scope"));
    }
    if response_type != "code" {
        return Err(error("unsupported_response_type"));
    }
    if method != "S256"
        || !BASE64_URL_SAFE_NO_PAD
            .decode(&code_challenge)
            .is_ok_and(|v| v.len() == 32)
        || !(1..=512).contains(&state.len())
        || !(1..=255).contains(&nonce.len())
        || prompt
            .as_deref()
            .is_some_and(|p| !matches!(p, "login" | "none" | "consent"))
        || max_age
            .as_ref()
            .is_some_and(|v| !(1..=9).contains(&v.len()) || !v.bytes().all(|c| c.is_ascii_digit()))
        || [&state, &nonce].iter().any(|v| v.chars().any(char::is_control))
    {
        return Err(error("invalid_request"));
    }
    Ok(Authorization {
        client_id,
        redirect_uri,
        state,
        nonce,
        code_challenge,
        prompt,
        max_age: max_age.and_then(|v| v.parse().ok()),
    })
}

fn now() -> i64 {
    laravel::now().timestamp().as_second()
}
fn random() -> String {
    BASE64_URL_SAFE_NO_PAD.encode(rand::random::<[u8; 32]>())
}
fn digest(value: &str) -> String {
    hex::encode(Sha256::digest(value))
}

impl Authorization {
    pub fn error(&self, reason: &str) -> String {
        failure(&self.redirect_uri, &self.state, reason)
    }
    pub fn reauthenticate(&self, auth_time: i64) -> bool {
        self.prompt.as_deref() == Some("login") || self.max_age.is_some_and(|age| age == 0 || now() - auth_time > age)
    }

    pub async fn start(&self, account: Option<u64>, reauth: bool) -> laravel::Result<(Attempt, String)> {
        let issued = now();
        Attempt::query().filter(Attempt::expires.le(issued)).delete().await?;
        let binding = random();
        let attempt = create!(Attempt {
            flow: random(),
            binding: digest(&binding),
            client_id: &self.client_id,
            payload: serde_json::to_string(self)?,
            account,
            stage: if reauth { "reauth" } else { "ready" },
            issued,
            expires: issued + 300
        })
        .await?;
        Ok((attempt, binding))
    }
}

pub async fn resume(flow: &str, binding: &str) -> laravel::Result<Option<Attempt>> {
    Attempt::query()
        .filter(
            Attempt::flow.eq(flow)
                & Attempt::binding.eq(digest(binding))
                & Attempt::expires.gt(now())
                & Attempt::stage.ne("issuing"),
        )
        .first()
        .await
}

pub async fn discard(client: &str) -> laravel::Result<()> {
    Attempt::query().filter(Attempt::client_id.eq(client)).delete().await?;
    Ok(())
}

pub enum Outcome {
    Confirm { application: Application, reauth: bool },
    Login,
    Redirect(String),
}

impl Attempt {
    pub async fn bind(&self, account: u64) -> laravel::Result<bool> {
        Ok(Attempt::query()
            .filter(
                Attempt::id.eq(self.id)
                    & Attempt::expires.gt(now())
                    & (Attempt::account.is_null() | Attempt::account.eq(account)),
            )
            .update()
            .account(Some(account))
            .await?
            == 1)
    }

    pub async fn decide(
        &self,
        user: &User,
        auth_time: i64,
        device: &str,
        choice: Option<&str>,
    ) -> laravel::Result<Outcome> {
        let body: Authorization = serde_json::from_str(&self.payload)?;
        let app = application(&self.client_id).await?.ok_or_else(invalid)?;
        laravel::abort_unless(body.redirect_uri == app.callback && self.bind(user.id).await?, 400)?;
        let current = || {
            Attempt::query().filter(
                Attempt::id.eq(self.id)
                    & Attempt::account.eq(user.id)
                    & Attempt::expires.gt(now())
                    & Attempt::stage.eq(&self.stage),
            )
        };
        if choice == Some("deny") {
            laravel::abort_unless(current().delete().await? == 1, 400)?;
            actions::record_activity(user.id, &self.client_id, "Acesso recusado").await?;
            return Ok(Outcome::Redirect(body.error("access_denied")));
        }
        if self.stage == "reauth" {
            if choice.is_none() {
                return Ok(Outcome::Confirm {
                    application: app,
                    reauth: true,
                });
            }
            laravel::abort_unless(
                choice == Some("reauth") && current().update().stage("renewed").await? == 1,
                400,
            )?;
            return Ok(Outcome::Login);
        }
        laravel::abort_unless(
            self.stage == "ready" || (self.stage == "renewed" && auth_time >= self.issued),
            400,
        )?;
        let consent = body.prompt.as_deref() == Some("consent")
            || Withdrawal::query()
                .filter(Withdrawal::account.eq(user.id) & Withdrawal::client_id.eq(&self.client_id))
                .exists()
                .await?
            || (!app.internal && !queries::connections(user).await?.grants.contains(&self.client_id));
        if consent && body.prompt.as_deref() == Some("none") {
            laravel::abort_unless(current().delete().await? == 1, 400)?;
            return Ok(Outcome::Redirect(body.error("consent_required")));
        }
        if consent && choice.is_none() {
            return Ok(Outcome::Confirm {
                application: app,
                reauth: false,
            });
        }
        laravel::abort_unless(choice == Some("allow") || (!consent && choice.is_none()), 400)?;
        // Never retry an uncertain issuance. The issuer consumes this claim in the code transaction.
        laravel::abort_unless(current().update().stage("issuing").await? == 1, 400)?;
        let location = integration_he4rt::authorize(integration_he4rt::Authorization {
            user_id: user.id,
            identity_version: user.identity_version,
            auth_time,
            device: app.internal.then_some(device),
            attempt: &self.flow,
            client_id: &self.client_id,
            redirect_uri: &app.callback,
            state: &body.state,
            nonce: &body.nonce,
            code_challenge: &body.code_challenge,
        })
        .await?;
        let mut target = Url::parse(&location)?;
        let params: Vec<_> = target
            .query_pairs()
            .map(|(k, v)| (k.into_owned(), v.into_owned()))
            .collect();
        target.set_query(None);
        laravel::abort_unless(
            target.as_str() == app.callback
                && params.len() == 2
                && params.iter().any(|(k, v)| k == "state" && v == &body.state)
                && params.iter().any(|(k, v)| k == "code" && !v.is_empty()),
            400,
        )?;
        actions::record_activity(
            user.id,
            &self.client_id,
            if consent { "Acesso permitido" } else { "Login realizado" },
        )
        .await?;
        Ok(Outcome::Redirect(location))
    }
}

fn invalid() -> laravel::Error {
    laravel::Error::msg("Aplicação indisponível")
}

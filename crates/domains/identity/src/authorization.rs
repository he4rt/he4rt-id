use crate::issuer::{self, Approval};
use crate::{Attempt, Scopes, Withdrawal, actions, digest, now, queries, random};
use accounts::User;
use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use laravel::auth::MustVerifyEmail;
use laravel::db;
use laravel::model::create;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use url::Url;

/// A new member creates the account, enrolls a factor and saves recovery codes before returning to the application.
pub const ATTEMPT_SECONDS: i64 = 30 * 60;

#[derive(Serialize, Deserialize)]
pub struct Authorization {
    pub client_id: String,
    pub redirect_uri: String,
    pub state: String,
    pub nonce: String,
    pub code_challenge: String,
    pub prompt: Option<String>,
    pub max_age: Option<i64>,
    #[serde(default)]
    pub scopes: Scopes,
}

pub struct Application {
    pub name: String,
    pub callback: String,
    pub sandbox: bool,
    owner: String,
}

impl Application {
    /// Nobody reviewed a test application, so it receives an e-mail only from its own owner.
    async fn allowed(&self, requested: Scopes, user: &User) -> laravel::Result<Scopes> {
        let shares_email =
            requested.email && (!self.sandbox || queries::subject(user.id).await?.as_ref() == Some(&self.owner));
        Ok(Scopes {
            email: shares_email,
            ..requested
        })
    }
}

pub async fn application(id: &str) -> laravel::Result<Option<Application>> {
    Ok(queries::active(id).await?.map(|client| Application {
        sandbox: client.is_sandbox(),
        owner: client.owner,
        name: client.name,
        callback: client.callback,
    }))
}

pub enum Invalid {
    Unsafe,
    Redirect(String),
}

fn failure(callback: &str, state: &str, reason: &str) -> String {
    let mut url = Url::parse(callback).expect("validated callback");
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
    let Some(scopes) = Scopes::parse(&scope) else {
        return Err(error("invalid_scope"));
    };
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
        scopes,
    })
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
            expires: issued + ATTEMPT_SECONDS
        })
        .await?;
        Ok((attempt, binding))
    }
}

pub async fn resume(flow: &str, binding: &str) -> laravel::Result<Option<Attempt>> {
    Attempt::query()
        .filter(Attempt::flow.eq(flow) & Attempt::binding.eq(digest(binding)) & Attempt::expires.gt(now()))
        .first()
        .await
}

pub enum Outcome {
    Confirm {
        application: Application,
        scopes: Scopes,
        email_withheld: bool,
        reauth: bool,
    },
    /// The member must confirm the address before an application can receive it.
    VerifyEmail {
        application: Application,
    },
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

    pub async fn decide(&self, user: &User, auth_time: i64, choice: Option<&str>) -> laravel::Result<Outcome> {
        let body: Authorization = serde_json::from_str(&self.payload)?;
        let app = application(&self.client_id).await?.ok_or_else(invalid)?;
        laravel::abort_unless(body.redirect_uri == app.callback && self.bind(user.id).await?, 400)?;
        let scopes = app.allowed(body.scopes, user).await?;
        let email_withheld = body.scopes.email && !scopes.email;
        let current = || {
            Attempt::query().filter(
                Attempt::id.eq(self.id)
                    & Attempt::account.eq(user.id)
                    & Attempt::expires.gt(now())
                    & Attempt::stage.eq(&self.stage),
            )
        };
        if choice == Some("deny") {
            db::transaction(async |_| {
                laravel::abort_unless(current().delete().await? == 1, 400)?;
                actions::record_activity(user.id, &self.client_id, "Acesso recusado").await
            })
            .await?;
            return Ok(Outcome::Redirect(body.error("access_denied")));
        }
        if self.stage == "reauth" {
            if choice.is_none() {
                return Ok(Outcome::Confirm {
                    application: app,
                    scopes,
                    email_withheld,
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
            || !queries::connections(user)
                .await?
                .iter()
                .any(|grant| grant.client_id == self.client_id && grant.shared().covers(scopes));
        if consent && body.prompt.as_deref() == Some("none") {
            laravel::abort_unless(current().delete().await? == 1, 400)?;
            return Ok(Outcome::Redirect(body.error("consent_required")));
        }
        if consent && scopes.email && !user.has_verified_email() {
            return Ok(Outcome::VerifyEmail { application: app });
        }
        if consent && choice.is_none() {
            return Ok(Outcome::Confirm {
                application: app,
                scopes,
                email_withheld,
                reauth: false,
            });
        }
        laravel::abort_unless(choice == Some("allow") || (!consent && choice.is_none()), 400)?;
        let location = db::transaction(async |_| {
            // Spending the attempt and issuing its code commit together, so only one decision wins.
            laravel::abort_unless(current().delete().await? == 1, 400)?;
            Withdrawal::query()
                .filter(Withdrawal::account.eq(user.id) & Withdrawal::client_id.eq(&self.client_id))
                .delete()
                .await?;
            let location = issuer::issue(Approval {
                user,
                auth_time,
                application: &app,
                request: &body,
                scopes,
            })
            .await?;
            let action = if consent { "Acesso permitido" } else { "Login realizado" };
            actions::record_activity(user.id, &self.client_id, action).await?;
            Ok(location)
        })
        .await?;
        Ok(Outcome::Redirect(location))
    }
}

fn invalid() -> laravel::Error {
    laravel::Error::msg("Aplicação indisponível")
}

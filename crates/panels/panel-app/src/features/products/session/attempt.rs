//! One sign-in in progress. It lives in an encrypted cookie, so only the browser that began it can finish it.
use identity::authorization::ATTEMPT_SECONDS;
use laravel::cookie::Cookie;
use laravel::prelude::*;
use laravel::str;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::requests::{BeginSession, FinishSession};
use crate::shared::product::{Visit, cookie, session_cookie};

#[derive(Deserialize, Serialize)]
pub struct Attempt {
    pub nonce: String,
    pub verifier: String,
    started: i64,
    fresh: bool,
}

fn now() -> i64 {
    laravel::now().timestamp().as_second()
}

pub fn cookie_name(product: &str, state: &str) -> String {
    format!("{}-{state}", session_cookie(product))
}

/// The names of the attempts that this browser left open in a product.
pub fn pending(request: &Request, product: &str) -> Vec<String> {
    let prefix = cookie_name(product, "");
    request
        .header("cookie")
        .unwrap_or_default()
        .split(';')
        .filter_map(|pair| pair.trim().split_once('='))
        .map(|(name, _)| name.to_owned())
        .filter(|name| name.starts_with(&prefix))
        .collect()
}

impl Attempt {
    pub fn begin(visit: &Visit, options: &BeginSession) -> laravel::Result<(String, Cookie)> {
        use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
        let state = str::random(43);
        let attempt = Self {
            nonce: str::random(43),
            verifier: str::random(64),
            started: now(),
            fresh: options.max_age.is_some() || options.prompt.as_deref() == Some("login"),
        };
        let mut url = url::Url::parse(&format!("{}/authorize", identity::issuer::origin()))?;
        url.query_pairs_mut()
            .append_pair("client_id", visit.product.id)
            .append_pair("redirect_uri", &visit.product.callback)
            .append_pair("response_type", "code")
            .append_pair("scope", "openid")
            .append_pair("state", &state)
            .append_pair("nonce", &attempt.nonce)
            .append_pair("code_challenge_method", "S256")
            .append_pair(
                "code_challenge",
                &BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(&attempt.verifier)),
            );
        if let Some(prompt) = &options.prompt {
            url.query_pairs_mut().append_pair("prompt", prompt);
        }
        if let Some(age) = &options.max_age {
            url.query_pairs_mut().append_pair("max_age", age);
        }
        let cookie = cookie(
            cookie_name(visit.product.id, &state),
            serde_json::to_string(&attempt)?,
            ATTEMPT_SECONDS,
        );
        Ok((url.into(), cookie))
    }

    pub fn resume(request: &Request, product: &str, input: &FinishSession) -> Option<Self> {
        let value = request.cookie(&cookie_name(product, input.state.as_deref()?))?;
        let attempt: Self = serde_json::from_str(&value).ok()?;
        (now() - attempt.started < ATTEMPT_SECONDS).then_some(attempt)
    }

    /// The ID proved this attempt, with a new authentication when the attempt demanded one.
    pub fn accepts(&self, proof: &identity::products::Proof) -> bool {
        proof.nonce == self.nonce && (!self.fresh || proof.auth_time >= self.started)
    }
}

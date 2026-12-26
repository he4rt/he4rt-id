//! Stateless endpoints. The authorization endpoint uses the panel's encrypted browser session.
use identity::issuer;
use laravel::{
    http::{Next, middleware, middleware::Throttle},
    prelude::*,
};
use serde_json::json;
use std::collections::BTreeMap;

pub fn routes(route: &mut Router) {
    route.middleware(identity_only).group(|route| {
        route.get("/.well-known/openid-configuration", discovery);
        route.get("/jwks.json", jwks);
        // Each attempt verifies an Argon2 hash. The limit keeps one address from exhausting the server.
        route
            .post("/token", token)
            .middleware(Throttle::per_minute(300).bucket("token"));
        route.get("/userinfo", userinfo);
        route.post("/userinfo", userinfo);
    });
}

#[middleware]
async fn identity_only(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await)
}

async fn discovery() -> Json<serde_json::Value> {
    Json(issuer::discovery())
}

async fn jwks() -> laravel::Result<Response> {
    // Short enough for clients to see a new key soon after a rotation.
    Ok(Json(issuer::jwks().await?).with_header("cache-control", "public, max-age=20"))
}

fn form(request: &Request) -> Option<BTreeMap<String, String>> {
    if request.header("content-type")?.split(';').next()? != "application/x-www-form-urlencoded" {
        return None;
    }
    let body = request.content()?;
    if body.len() > 16384 {
        return None;
    }
    let mut data = BTreeMap::new();
    for (key, value) in url::form_urlencoded::parse(body) {
        if data.insert(key.into_owned(), value.into_owned()).is_some() {
            return None;
        }
    }
    Some(data)
}

fn error(status: u16, reason: &str) -> Response {
    Json(json!({"error":reason})).with_status(status)
}

fn invalid_client() -> Response {
    error(401, "invalid_client").with_header("www-authenticate", "Basic realm=\"He4rt ID\"")
}

fn unavailable(error: laravel::Error) -> Response {
    laravel::report(error);
    self::error(503, "temporarily_unavailable")
}

async fn token(request: Request) -> Response {
    let fields = form(&request).unwrap_or_default();
    let credentials = request.header("authorization").unwrap_or_default();
    match issuer::token(credentials, &fields).await {
        Ok(Ok(tokens)) => Json(tokens).into_response(),
        Ok(Err("invalid_client")) => invalid_client(),
        Ok(Err(reason)) => error(400, reason),
        Err(error) => unavailable(error),
    }
}

async fn userinfo(request: Request) -> Response {
    let denied = || error(401, "invalid_token").with_header("www-authenticate", "Bearer error=\"invalid_token\"");
    let Some((kind, token)) = request
        .header("authorization")
        .and_then(|header| header.split_once(' '))
    else {
        return denied();
    };
    if !kind.eq_ignore_ascii_case("bearer") || token.is_empty() || token.contains(char::is_whitespace) {
        return denied();
    }
    match issuer::userinfo(token).await {
        Ok(Some(sub)) => Json(json!({"sub":sub})).into_response(),
        Ok(None) => denied(),
        Err(error) => unavailable(error),
    }
}

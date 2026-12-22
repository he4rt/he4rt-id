//! Stateless endpoints. The authorization endpoint uses the panel's encrypted browser session.
use base64::prelude::{BASE64_STANDARD, Engine};
use laravel::{
    http::{Next, middleware},
    prelude::*,
};
use serde_json::json;
use std::collections::BTreeMap;

pub fn routes(route: &mut Router) {
    route.middleware(identity_only).group(|route| {
        route.post("/token", token);
        route.get("/userinfo", userinfo);
        route.post("/userinfo", userinfo);
        route.post("/session/check", session);
    });
}

#[middleware]
async fn identity_only(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await.with_header("cache-control", "no-store"))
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

fn basic(header: &str) -> Option<(String, String)> {
    let (method, encoded) = header.split_once(' ')?;
    if !method.eq_ignore_ascii_case("basic") {
        return None;
    }
    let decoded = String::from_utf8(BASE64_STANDARD.decode(encoded).ok()?).ok()?;
    let (id, secret) = decoded.split_once(':')?;
    if id.is_empty() || decoded.contains(['&', '=']) {
        return None;
    }
    let (client, _) = url::form_urlencoded::parse(id.as_bytes()).next()?;
    Some((client.into_owned(), secret.to_string()))
}

fn error(status: u16, reason: &str) -> Response {
    Json(json!({"error":reason})).with_status(status)
}

fn invalid_client() -> Response {
    error(401, "invalid_client").with_header("www-authenticate", "Basic realm=\"He4rt ID\"")
}

async fn token(request: Request) -> laravel::Result<Response> {
    let auth = request.header("authorization").unwrap_or_default();
    let Some((id, _)) = basic(auth) else {
        return Ok(invalid_client());
    };
    if identity::authorization::application(&id).await?.is_none() {
        return Ok(invalid_client());
    }
    let Some(fields) = form(&request) else {
        return Ok(error(400, "invalid_request"));
    };
    Ok(match integration_he4rt::token(auth, &fields).await {
        None => error(503, "temporarily_unavailable"),
        Some(result) => match result["error"].as_str() {
            Some("invalid_client") => invalid_client(),
            Some("server_error") => error(503, "temporarily_unavailable"),
            Some(reason) => error(400, reason),
            None if result["access_token"].is_string() => Json(result).into_response(),
            _ => error(503, "temporarily_unavailable"),
        },
    })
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
    match integration_he4rt::verify(token).await {
        Some(result) if result["sub"].is_string() => Json(json!({"sub":result["sub"]})).into_response(),
        Some(result) if result["error"] == "invalid_token" => denied(),
        _ => error(503, "temporarily_unavailable"),
    }
}

async fn session(request: Request) -> Response {
    let Some((id, secret)) = request.header("authorization").and_then(basic) else {
        return invalid_client();
    };
    if request.header("cookie").is_some()
        || request.header("origin").is_some()
        || !integration_he4rt::products().iter().any(|product| product.id == id)
    {
        return invalid_client();
    }
    let Some(fields) = form(&request) else {
        return error(400, "invalid_request");
    };
    let uuid = |value: &String| {
        value.len() == 36
            && value.bytes().enumerate().all(|(i, c)| {
                if matches!(i, 8 | 13 | 18 | 23) {
                    c == b'-'
                } else {
                    c.is_ascii_hexdigit() && !c.is_ascii_uppercase()
                }
            })
    };
    if fields.len() != 2 || !fields.get("sub").is_some_and(uuid) || !fields.get("session").is_some_and(uuid) {
        return error(400, "invalid_request");
    }
    match integration_he4rt::check_session(&id, &secret, &fields["sub"], &fields["session"]).await {
        Some(result) if result["active"].is_boolean() => Json(json!({"active":result["active"]})).into_response(),
        Some(result) if result["error"] == "invalid_client" => invalid_client(),
        _ => error(503, "temporarily_unavailable"),
    }
}

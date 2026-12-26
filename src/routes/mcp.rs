use identity::issuer::origin;
use identity_mcp::{issuer, oauth, resource};
use laravel::{http::middleware::Throttle, prelude::*};
use serde_json::{Value, json};

pub fn routes(route: &mut Router) {
    route.middleware(super::identity_only).group(|route| {
        route.get("/.well-known/oauth-protected-resource/mcp", metadata);
        route.get("/.well-known/oauth-authorization-server/oauth/mcp", discovery);
        route
            .post("/oauth/mcp/register", register)
            .middleware(Throttle::per_minute(30).bucket("mcp-registration"));
        route
            .post("/oauth/mcp/token", token)
            .middleware(Throttle::per_minute(80).bucket("mcp-token"));
    });
}

async fn metadata() -> Json<Value> {
    Json(
        json!({"resource":resource(),"authorization_servers":[issuer()],"scopes_supported":["mcp"],"bearer_methods_supported":["header"]}),
    )
}

async fn discovery() -> Json<Value> {
    Json(json!({
        "issuer":issuer(),
        "authorization_endpoint":format!("{}/app/mcp/authorize",origin()),
        "registration_endpoint":format!("{}/register",issuer()),
        "token_endpoint":format!("{}/token",issuer()),
        "response_types_supported":["code"], "grant_types_supported":["authorization_code","refresh_token"],
        "token_endpoint_auth_methods_supported":["none"], "code_challenge_methods_supported":["S256"],
        "scopes_supported":["mcp"]
    }))
}

fn error(reason: &str) -> Response {
    Json(json!({"error":reason})).with_status(400)
}

fn body<'a>(request: &'a Request, kind: &str) -> Option<&'a [u8]> {
    if request.header("content-type")?.split(';').next()?.trim() != kind {
        return None;
    }
    request.content().filter(|b| b.len() <= 16384).map(AsRef::as_ref)
}

async fn register(request: Request) -> laravel::Result<Response> {
    let Some(input) =
        body(&request, "application/json").and_then(|b| serde_json::from_slice::<oauth::Registration>(b).ok())
    else {
        return Ok(error("invalid_client_metadata"));
    };
    Ok(match input.register()? {
        Ok(data) => Json(data).with_status(201),
        Err(reason) => error(reason),
    })
}

async fn token(request: Request) -> laravel::Result<Response> {
    let Some(fields) = body(&request, "application/x-www-form-urlencoded").and_then(oauth::fields) else {
        return Ok(error("invalid_request"));
    };
    if request.header("authorization").is_some() {
        return Ok(error("invalid_client"));
    }
    Ok(match identity_mcp::exchange(&fields).await? {
        Ok(data) => Json(data).with_header("pragma", "no-cache"),
        Err(reason) => error(reason),
    })
}

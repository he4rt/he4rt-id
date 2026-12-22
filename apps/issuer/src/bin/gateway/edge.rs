use super::{Gateway, HOST, ISSUER, LOCAL, Result, ensure, json};
use http_body_util::{BodyExt, Full, Limited};
use hyper::{
    Request, Response,
    body::{Bytes, Incoming},
    header,
    server::conn::http1,
    service::service_fn,
};
use hyper_util::rt::TokioIo;
use regex::RegexSet;
use std::{
    fs,
    sync::{Arc, LazyLock},
    time::Duration,
};
use tokio::{net::TcpListener, task::JoinHandle, time::timeout};
use tokio_rustls::{
    TlsAcceptor,
    rustls::{
        ServerConfig,
        pki_types::{CertificateDer, PrivateKeyDer, pem::PemObject},
    },
};

type Reply = Response<Full<Bytes>>;

fn allowed(method: &str, path: &str) -> bool {
    static RULES: LazyLock<RegexSet> = LazyLock::new(|| {
        RegexSet::new([
            r"^GET /$",
            r"^GET /(login|register|forgot-password|reset-password/[A-Za-z0-9_-]{43}|favicon\.svg)$",
            r"^GET /build/([a-zA-Z0-9_-][a-zA-Z0-9_.-]*/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$",
            r"^GET /app(/two-factor|/account/(profile|security)|/developers)?$",
            r"^GET /admin/identity$",
            r"^(GET|POST) /(authorize|userinfo)$",
            r"^POST /(token|session/check|login|register|forgot-password|reset-password)$",
            r"^POST /app/(logout|account/consent|two-factor/(totp/)?(options|verify)|developers(/[1-9][0-9]*/secrets)?)$",
            r"^POST /admin/identity/(accounts/[1-9][0-9]*/(suspensions|reactivations)|clients/[1-9][0-9]*/reviews|keys)$",
            r"^PUT /app/account/(profile|security|avatar)$",
            r"^DELETE /app/account/grants/(academy|conf|developers|app[a-f0-9]{24})$",
            r"^DELETE /app/(account/sessions(/[0-9a-f]{64})?|developers/[1-9][0-9]*)$",
        ])
        .expect("valid gateway routes")
    });
    RULES.is_match(format!("{method} {path}").as_str())
}

fn response(code: u16, body: impl Into<Bytes>, content: &str) -> Reply {
    Response::builder()
        .status(code)
        .header("content-type", content)
        .body(Full::new(body.into()))
        .unwrap()
}

fn error(status: u16, reason: &str) -> Reply {
    response(status, json!({"error":reason}).to_string(), "application/json")
}

async fn handle(g: &Gateway, req: Request<Incoming>) -> Result<Reply> {
    let (parts, body) = req.into_parts();
    let uri = parts.uri;
    let method = parts.method;
    let path = uri.path();
    let headers = parts.headers;
    if headers.get("host").is_none_or(|v| v != HOST)
        || uri.authority().is_some()
        || uri.to_string().len() > 8192
        || headers.get_all("authorization").iter().count() > 1
    {
        return Ok(error(400, "invalid_request"));
    }
    if method == "GET" {
        let asset = match path {
            "/health" => return Ok(response(200, r#"{"ok":true}"#, "application/json")),
            "/.well-known/openid-configuration" => {
                return Ok(response(200, g.metadata.to_string(), "application/json"));
            }
            "/jwks.json" => {
                let mut result = response(200, json!({"keys":g.ring.keys()}).to_string(), "application/json");
                result
                    .headers_mut()
                    .insert(header::CACHE_CONTROL, "public, max-age=20".parse()?);
                return Ok(result);
            }
            "/identity-pass.svg" => Some(("identity-pass.svg", "image/svg+xml")),
            "/identity.css" => Some(("identity.css", "text/css")),
            "/identity.js" => Some(("identity.js", "text/javascript")),
            "/identity.woff2" => Some(("identity.woff2", "font/woff2")),
            _ => None,
        };
        if let Some((file, mime)) = asset {
            return Ok(response(200, fs::read(g.home.join("assets").join(file))?, mime));
        }
    }
    if method != "GET"
        && !matches!(path, "/authorize" | "/token" | "/userinfo" | "/session/check")
        && headers.get("origin").is_none_or(|value| value != ISSUER)
    {
        return Ok(error(403, "forbidden"));
    }
    if !allowed(method.as_str(), path) {
        return Ok(error(404, "not_found"));
    }
    let limit = if matches!(path, "/authorize" | "/token" | "/session/check" | "/userinfo") {
        16384
    } else {
        1024 * 1024
    };
    let Ok(body) = Limited::new(body, limit).collect().await else {
        return Ok(error(400, "invalid_request"));
    };
    let mut request = g
        .http
        .request(method, format!("{LOCAL}{uri}"))
        .header("host", HOST)
        .header("x-forwarded-proto", "https");
    for name in [
        "cookie",
        "content-type",
        "accept",
        "origin",
        "referer",
        "user-agent",
        "x-requested-with",
        "x-xsrf-token",
        "x-csrf-token",
        "x-inertia",
        "x-inertia-version",
        "x-inertia-partial-component",
        "x-inertia-partial-data",
        "x-inertia-partial-except",
        "x-inertia-error-bag",
        "x-inertia-reset",
    ] {
        if let Some(value) = headers.get(name) {
            request = request.header(name, value)
        }
    }
    if matches!(path, "/token" | "/userinfo" | "/session/check")
        && let Some(value) = headers.get("authorization")
    {
        request = request.header("authorization", value)
    }
    let incoming = request.body(body.to_bytes()).send().await?;
    if path == "/" && incoming.status() == 200 {
        return Ok(response(
            200,
            fs::read(g.home.join("assets/index.html"))?,
            "text/html; charset=utf-8",
        ));
    }
    let mut result = Response::builder().status(incoming.status());
    for (name, value) in incoming.headers() {
        if matches!(
            name.as_str(),
            "connection" | "transfer-encoding" | "content-length" | "referrer-policy" | "cache-control"
        ) {
            continue;
        }
        if matches!(name.as_str(), "location" | "x-inertia-location" | "x-inertia-redirect") {
            let target = url::Url::parse(ISSUER)?.join(value.to_str()?)?;
            ensure!(target.scheme() == "https" && target.username().is_empty() && target.password().is_none());
            ensure!(
                target.origin().ascii_serialization() == ISSUER
                    || matches!(path, "/authorize" | "/app" | "/app/account/consent")
            );
        }
        result = result.header(name, value);
    }
    Ok(result.body(Full::new(incoming.bytes().await?))?)
}

pub async fn serve(gateway: Arc<Gateway>) -> Result<JoinHandle<Result<()>>> {
    let certs = CertificateDer::pem_file_iter(gateway.home.join("tls.pem"))?.collect::<Result<Vec<_>, _>>()?;
    let key = PrivateKeyDer::from_pem_file(gateway.home.join("tls.key"))?;
    let config =
        ServerConfig::builder_with_provider(Arc::new(tokio_rustls::rustls::crypto::aws_lc_rs::default_provider()))
            .with_safe_default_protocol_versions()?
            .with_no_client_auth()
            .with_single_cert(certs, key)?;
    let tls = TlsAcceptor::from(Arc::new(config));
    let listener = TcpListener::bind("127.0.0.1:19443").await?;
    Ok(tokio::spawn(async move {
        loop {
            let (client, _) = listener.accept().await?;
            let tls = tls.clone();
            let gateway = gateway.clone();
            tokio::spawn(async move {
                let Ok(Ok(tls)) = timeout(Duration::from_secs(5), tls.accept(client)).await else {
                    return;
                };
                let service = service_fn(|req| {
                    let gateway = gateway.clone();
                    async move {
                        let mut reply = handle(&gateway, req)
                            .await
                            .unwrap_or_else(|_| error(503, "temporarily_unavailable"));
                        let headers = reply.headers_mut();
                        headers
                            .entry(header::CACHE_CONTROL)
                            .or_insert(header::HeaderValue::from_static("no-store"));
                        headers.insert(header::X_FRAME_OPTIONS, header::HeaderValue::from_static("DENY"));
                        headers.insert(
                            header::X_CONTENT_TYPE_OPTIONS,
                            header::HeaderValue::from_static("nosniff"),
                        );
                        headers.insert(header::REFERRER_POLICY, header::HeaderValue::from_static("no-referrer"));
                        headers.insert(
                            header::CONTENT_SECURITY_POLICY,
                            header::HeaderValue::from_static(
                                "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
                            ),
                        );
                        Ok::<_, std::convert::Infallible>(reply)
                    }
                });
                let _ = timeout(
                    Duration::from_secs(35),
                    http1::Builder::new().serve_connection(TokioIo::new(tls), service),
                )
                .await;
            });
        }
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exposes_only_identity_routes() {
        for path in [
            "/app/identity-proof",
            "/admin",
            "/internal/identity/rotation",
            "/app/teams",
            "/build/../internal",
            "/admin/setup/mail",
            "/app/account/grants/unknown",
        ] {
            for method in ["GET", "POST", "DELETE", "PUT"] {
                assert!(!allowed(method, path))
            }
        }
        assert!(allowed("POST", "/app/account/consent"));
        assert!(!allowed("GET", "/app/account/consent"));
        assert!(allowed("DELETE", "/app/account/grants/academy"));
        assert!(allowed("GET", "/admin/identity"));
    }
}

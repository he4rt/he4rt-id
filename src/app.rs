use accounts::User;
use laravel::foundation::ApplicationBuilder;
use laravel::head::{Head, OgType, Robots};
use laravel::http::{Next, middleware};
use laravel::prelude::{Request, Response};
use laravel::{Application, model};

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_schema(laravel::db::schema!("database/schema"))
        .with_providers(|providers| {
            providers.add(accounts::AccountsServiceProvider);
            providers.add(notifications::NotificationsServiceProvider);
            providers.add(integration_resend::ResendServiceProvider);
        })
        .with_services(crate::mail_views::register)
        .with_middleware(|middleware, _| {
            middleware.trust_proxies(["127.0.0.1"]);
            middleware.trust_forwarded_headers(["X-Forwarded-For", "X-Forwarded-Proto"]);
            middleware.append(protect_identity);
        })
        .with_head(|head, config| {
            head.defaults(Head::new().og_type(OgType::Website).og_site_name(&config.app.name));
            head.errors(Head::new().title("Não foi possível abrir").robots(Robots::NoIndex));
            head.error(404, Head::new().title("Página não encontrada"));
        })
        .with_errors(|errors, _| {
            errors.dont_flash(["credential", "code", "refresh_token", "code_verifier", "client_secret"]);
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
            auth.tokens().prefix("he4rt_");
            // Registrar::discover does not include #[auth::page] handlers from panel crates.
            auth.discover("panel_app");
        })
        .with_routing(|routing, _| {
            routing.api(crate::routes::api::routes);
            routing.routes(crate::routes::oidc::routes);
            routing.routes(crate::routes::mcp::routes);
            routing.web(crate::routes::two_factor::routes);
            routing.web(crate::routes::verification::routes);
            routing.routes(crate::routes::webhooks::routes);
            routing.health("/up");
        })
}

pub fn create() -> Application {
    configure().create()
}

/// The ID signs people in to other sites, so its pages are never framed, cached or leaked in a referrer.
/// Its own requests keep the referrer, because Inertia visits need it to return to the form they came from.
#[middleware]
async fn protect_identity(request: Request, next: Next) -> laravel::Result<Response> {
    let cacheable = request.path() == "/jwks.json" || request.path().starts_with("/build/");
    let response = next.run(request).await;
    if !accounts::identity::enabled() {
        return Ok(response);
    }
    let response = response
        .with_header("x-frame-options", "DENY")
        .with_header("referrer-policy", "same-origin")
        .with_header(
            "content-security-policy",
            "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
        );
    Ok(if cacheable {
        response
    } else {
        response.with_header("cache-control", "no-store")
    })
}

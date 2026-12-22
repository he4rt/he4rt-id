use accounts::User;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, model};

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_schema(laravel::db::schema!("database/schema"))
        .with_providers(|providers| {
            providers.add(accounts::AccountsServiceProvider);
            providers.add(integration_he4rt::He4rtServiceProvider);
            providers.add(notifications::NotificationsServiceProvider);
            providers.add(integration_resend::ResendServiceProvider);
        })
        .with_services(crate::mail_views::register)
        .with_middleware(|middleware, _| {
            middleware.trust_proxies(["127.0.0.1"]);
        })
        .with_errors(|errors, _| {
            errors.dont_flash(["credential", "code"]);
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
            // Registrar::discover does not include #[auth::page] handlers from panel crates.
            auth.discover("panel_app");
        })
        .with_routing(|routing, _| {
            routing.routes(crate::routes::identity::routes);
            routing.routes(crate::routes::oidc::routes);
            routing.routes(crate::routes::webhooks::routes);
            routing.health("/up");
        })
}

pub fn create() -> Application {
    configure().create()
}

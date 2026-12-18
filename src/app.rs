use accounts::User;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, model};

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_schema(laravel::db::schema!("database/schema"))
        .with_errors(|errors, _| {
            errors.dont_flash(["credential", "code"]);
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
            // Registrar::discover does not include #[auth::page] handlers from panel crates.
            auth.discover("panel_app");
        })
        .with_routing(|routing, _| {
            routing.health("/up");
        })
}

pub fn create() -> Application {
    configure().create()
}

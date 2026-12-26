use accounts::User;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use panel_app::PanelAppServiceProvider;

pub const ISSUER: &str = "https://id.he4rt.test";

pub fn create() -> Application {
    app::testing::configure()
        .with_envs([
            ("APP_URL", ISSUER),
            ("HE4RT_ID", "true"),
            ("HE4RT_ID_LOCAL_PASSWORD_ONLY", "true"),
            ("SESSION_DRIVER", "database"),
        ])
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

pub async fn sign_in(app: &Application, user: &User) -> TestResponse {
    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
}

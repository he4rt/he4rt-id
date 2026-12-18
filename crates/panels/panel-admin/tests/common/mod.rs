use laravel::testing::prelude::*;
use panel_admin::PanelAdminServiceProvider;

pub fn create() -> Application {
    app::testing::configure()
        .with_envs([("FEATURE_STORE", "database")])
        .with_providers(|providers| {
            providers.add(PanelAdminServiceProvider);
        })
        .create()
}

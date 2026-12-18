use laravel::testing::prelude::*;
use panel_app::PanelAppServiceProvider;

pub fn create() -> Application {
    app::testing::configure()
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

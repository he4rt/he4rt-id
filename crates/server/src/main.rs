use std::process::ExitCode;

// mimalloc handles a server's many small, short-lived allocations across threads faster than the system allocator...
#[global_allocator]
static GLOBAL: mimalloc::MiMalloc = mimalloc::MiMalloc;

fn main() -> ExitCode {
    app::configure()
        .with_providers(|providers| {
            #[cfg(feature = "panel-app")]
            providers.add(panel_app::PanelAppServiceProvider);
            #[cfg(feature = "panel-admin")]
            providers.add(panel_admin::PanelAdminServiceProvider);
            #[cfg(feature = "panel-docs")]
            providers.add(panel_docs::PanelDocsServiceProvider);
        })
        .run()
}

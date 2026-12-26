use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    route.get("/two-factor-challenge", show);
}

// The session guard is shared with binaries that don't link the account panel.
#[laravel::auth::page(two_factor_challenge)]
async fn show() -> Redirect {
    Redirect::to("/app/two-factor")
}

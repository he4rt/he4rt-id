use laravel::http::{Next, middleware, middleware::Throttle};
use laravel::prelude::*;

use crate::features::account::two_factor::handlers::{
    challenges, identity_proofs, login_challenges, sessions, totp, verifications,
};
use crate::shared::two_factor::{identity_mode, totp_enabled};

#[middleware]
async fn require_totp(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(totp_enabled().await?, 404)?;
    Ok(next.run(request).await)
}

#[middleware]
async fn require_identity_mode(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(identity_mode(), 404)?;
    Ok(next.run(request).await)
}

pub fn guests(route: &mut Router) {
    route
        .post("/login/passkey/options", login_challenges::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-options"));
    route
        .post("/login/passkey/verify", sessions::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-verifications"));
}

pub fn routes(route: &mut Router) {
    route
        .get("/identity-proof", identity_proofs::show)
        .middleware(require_identity_mode);
    route.get("/two-factor", challenges::show);
    route
        .post("/two-factor/options", challenges::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-options"));
    route
        .post("/two-factor/verify", verifications::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-verifications"));
    route.middleware(require_totp).group(|route| {
        route
            .post("/two-factor/totp/options", totp::store)
            .middleware(Throttle::per_minute(5).bucket("totp-options"));
        route
            .post("/two-factor/totp/verify", totp::update)
            .middleware(Throttle::per_minute(5).bucket("totp-verifications"));
    });
}

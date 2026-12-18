use accounts::flags;
use laravel::feature::RequireFeature;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::account::two_factor::handlers::{challenges, login_challenges, sessions, totp, verifications};

pub fn guests(route: &mut Router) {
    route
        .post("/login/passkey/options", login_challenges::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-options"));
    route
        .post("/login/passkey/verify", sessions::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-verifications"));
}

pub fn routes(route: &mut Router) {
    route.get("/two-factor", challenges::show);
    route
        .post("/two-factor/options", challenges::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-options"));
    route
        .post("/two-factor/verify", verifications::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-verifications"));
    route
        .middleware(RequireFeature::new(flags::two_factor).otherwise(async || laravel::abort(404)))
        .group(|route| {
            route
                .post("/two-factor/totp/options", totp::store)
                .middleware(Throttle::per_minute(5).bucket("totp-options"));
            route
                .post("/two-factor/totp/verify", totp::update)
                .middleware(Throttle::per_minute(5).bucket("totp-verifications"));
        });
}

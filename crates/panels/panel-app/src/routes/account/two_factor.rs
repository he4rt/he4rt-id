use accounts::{User, identity};
use laravel::auth::{Auth, Authenticate};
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
pub(super) async fn require_identity_mode(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(identity_mode(), 404)?;
    Ok(next.run(request).await)
}

#[middleware]
async fn require_current_session(
    Authenticated(user): Authenticated<User>,
    auth: Auth<User>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    if identity_mode() && !identity::current(&user, &session) {
        auth.logout().await?;
        return Ok(redirect!(crate::features::account::auth::handlers::sessions::create).into_response());
    }
    Ok(next.run(request).await)
}

#[middleware]
async fn require_starter(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(!identity_mode(), 404)?;
    Ok(next.run(request).await)
}

pub fn guests(route: &mut Router) {
    route.middleware(require_starter).group(guest_passkeys);
}

fn guest_passkeys(route: &mut Router) {
    route
        .post("/login/passkey/options", login_challenges::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-options"));
    route
        .post("/login/passkey/verify", sessions::store)
        .middleware(Throttle::per_minute(5).bucket("passkey-login-verifications"));
}

#[middleware]
async fn preserve_feedback(session: Session, request: Request, next: Next) -> laravel::Result<Response> {
    // A proof is an internal read before the browser follows its redirect, including a failed login.
    session.reflash();
    Ok(next.run(request).await)
}

pub fn identity_proof(route: &mut Router) {
    route
        .prefix("/app")
        .middleware(preserve_feedback)
        .middleware(Authenticate)
        .middleware(require_current_session)
        .group(|route| {
            route
                .get("/identity-proof", identity_proofs::show)
                .middleware(require_identity_mode);
        });
}

pub fn routes(route: &mut Router) {
    route
        .middleware(require_current_session)
        .middleware(require_second_factor)
        .group(challenge);
}

#[middleware]
async fn require_second_factor(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(!identity::password_only(), 404)?;
    Ok(next.run(request).await)
}

fn challenge(route: &mut Router) {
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

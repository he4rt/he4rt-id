use accounts::{User, actions};
use laravel::auth::{Authenticate, EmailVerification, InvalidVerificationLink};
use laravel::http::middleware::Throttle;
use laravel::prelude::*;
use laravel::url::InvalidSignature;

pub fn routes(route: &mut Router) {
    route
        .get("/verify-email/{id}/{hash}", show)
        .middleware(super::identity_only)
        .middleware(Authenticate)
        .middleware(Throttle::per_minute(6).bucket("verifications"));
}

// Like the two-factor page, it lives here for the binaries that don't link the account panel.
#[laravel::auth::page(verify_email)]
async fn show(
    Authenticated(user): Authenticated<User>,
    verification: EmailVerification<User>,
) -> laravel::Result<Redirect> {
    let status = match actions::confirm_email(&user, &verification).await {
        Ok(()) => "E-mail confirmado.",
        Err(error) if error.is::<InvalidSignature>() || error.is::<InvalidVerificationLink>() => {
            "Este link expirou ou é de outro e-mail. Envie um novo link."
        }
        Err(error) => return Err(error),
    };
    Ok(Redirect::to("/app/account/profile").with("status", status))
}

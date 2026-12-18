use accounts::User;
use laravel::auth::Auth;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::requests::UpdatePassword;
use crate::shared::data::Account;

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    session: laravel::session::Session,
) -> laravel::Result<Page> {
    head::merge(Head::new().title("Segurança"));
    let passkey_enrolled = accounts::passkeys::enrolled(user.id).await?;
    let totp_enabled = laravel::feature::active(accounts::flags::two_factor).await?;
    let totp_enrolled = accounts::second_factor::totp_enrolled(user.id).await?;
    let account = Account::from_user(user, &session).await?;
    Ok(inertia::render(
        "profile/security",
        props! { account, passkeyEnrolled => passkey_enrolled, totpEnabled => totp_enabled, totpEnrolled => totp_enrolled },
    ))
}

pub async fn update(auth: Auth<User>, Valid(input): Valid<UpdatePassword>) -> laravel::Result<Redirect> {
    auth.update_password(&input.password).await?;
    inertia::clear_history()?;
    Ok(redirect!(edit).with("status", "Senha alterada. Suas outras sessões foram encerradas."))
}

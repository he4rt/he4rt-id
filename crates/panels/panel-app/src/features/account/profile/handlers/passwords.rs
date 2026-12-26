use accounts::{User, actions, identity, queries};
use laravel::auth::Auth;
use laravel::db;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::{data::SessionRow, requests::UpdatePassword};
use crate::shared::data::Account;

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    session: laravel::session::Session,
) -> laravel::Result<Page> {
    head::merge(Head::new().title("Segurança"));
    let passkey_enrolled = accounts::passkeys::enrolled(user.id).await?;
    let totp_enabled = crate::shared::two_factor::totp_enabled().await?;
    let devices: Vec<SessionRow> = if identity::enabled() {
        queries::devices(&user, &session.id())
            .await?
            .into_iter()
            .map(Into::into)
            .collect()
    } else {
        Vec::new()
    };
    let totp_enrolled = accounts::second_factor::totp_enrolled(user.id).await?;
    let recovery_codes = accounts::recovery_codes::remaining(user.id).await?;
    let recent_proof = crate::shared::two_factor::recent_proof(&user, &session);
    let account = Account::from_user(user, &session).await?;
    Ok(inertia::render(
        "profile/security",
        props! {
            account, devices,
            passkeyEnrolled => passkey_enrolled, totpEnabled => totp_enabled,
            totpEnrolled => totp_enrolled, passwordOnly => identity::password_only(),
            recoveryCodes => recovery_codes, recentProof => recent_proof
        },
    ))
}

pub async fn update(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<UpdatePassword>,
) -> laravel::Result<Redirect> {
    if identity::enabled() {
        db::transaction(async |_| {
            auth.update_password(&input.password).await?;
            laravel::auth::PersonalAccessToken::revoke_all(&user).await?;
            actions::revoke_sessions(&user).await
        })
        .await?;
        session.put(identity::VERSION, user.identity_version + 1);
    } else {
        auth.update_password(&input.password).await?;
    }
    inertia::clear_history()?;
    Ok(redirect!(edit).with("status", "Senha alterada. Suas outras sessões foram encerradas."))
}

use accounts::{User, recovery_codes};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use super::super::requests::CreateRecoveryCodes;
use crate::shared::two_factor::recent_proof;

/// The codes go straight to the page that asked. The session never holds them.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(_): Valid<CreateRecoveryCodes>,
) -> laravel::Result<Response> {
    if !recent_proof(&user, &session) {
        invalid!(confirmed => "Confirme sua identidade antes de gerar os códigos.");
    }
    let codes = recovery_codes::issue(user.id).await?;
    Ok(Json(json!({ "recoveryCodes": codes })).with_header("cache-control", "no-store"))
}

use accounts::User;
use laravel::prelude::*;
use serde_json::json;

use crate::shared::two_factor::proof_time;

pub async fn show(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Response> {
    let proof = json!({
        "user_id": user.id,
        "name": user.name,
        "email": user.email,
        "auth_time": proof_time(&user, &session),
    });
    Ok(Json(proof).with_header("cache-control", "no-store"))
}

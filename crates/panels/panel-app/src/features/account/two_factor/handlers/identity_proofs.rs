use accounts::User;
use laravel::prelude::*;
use serde_json::json;

use crate::shared::two_factor::{identity_auth_time, local_password_only};

pub async fn show(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Response> {
    let proof = json!({
        "user_id": user.id,
        "name": user.name,
        "email": user.email,
        "auth_time": identity_auth_time(&user, &session),
        "password_only": local_password_only(),
    });
    Ok(Json(proof).with_header("cache-control", "no-store"))
}

use accounts::{User, UserPolicy, identity};
use laravel::prelude::*;
use serde_json::json;

pub async fn show(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Response> {
    let authenticated = identity::auth_time(&user, &session);
    let proof = json!({
        "user_id": user.id,
        "name": user.name,
        "email": user.email,
        "avatar": user.avatar,
        "auth_time": authenticated,
        "device": authenticated.map(|_| accounts::queries::device_handle(&session.id())),
        "identity_version": user.identity_version,
        "can_admin": authenticated.is_some() && user.can(UserPolicy::access_admin, ()).await?,
        "password_only": identity::password_only(),
    });
    Ok(Json(proof).with_header("cache-control", "no-store"))
}

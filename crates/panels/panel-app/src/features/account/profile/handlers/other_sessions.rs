use accounts::User;
use identity::{actions, products};
use laravel::{auth::Auth, inertia, prelude::*, validation::ValidRequest};

use super::super::requests::DeleteOtherSessions;
use super::passwords;
use crate::shared::product::session_cookie;

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    session: Session,
    form: ValidRequest<DeleteOtherSessions>,
) -> laravel::Result<Redirect> {
    let keys = products::all()
        .into_iter()
        .filter_map(|product| {
            let key = form.request().cookie(&session_cookie(product.id))?;
            Some((product, key))
        })
        .collect();
    let renewed = actions::logout_other_devices(&user, &auth, &session, &form.password, keys).await?;
    laravel::abort_unless(renewed, 403)?;
    inertia::clear_history()?;
    Ok(redirect!(passwords::edit).with("status", "Você saiu dos outros dispositivos."))
}

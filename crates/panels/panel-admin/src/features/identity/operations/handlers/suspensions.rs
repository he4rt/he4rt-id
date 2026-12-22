use accounts::User;
use identity_admin::actions::set_account_suspension;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::{ReturnPage, SuspendAccount};
use super::operations::index;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    user: User,
    Query(filters): Query<ReturnPage>,
    Valid(_): Valid<SuspendAccount>,
) -> laravel::Result<Redirect> {
    if !set_account_suspension(&actor, &user, true).await? {
        invalid!(confirmed => "A conta já está suspensa ou mudou de estado. Atualize a lista.");
    }
    Ok(redirect!(index).with_query(filters).with("status", "Conta suspensa."))
}

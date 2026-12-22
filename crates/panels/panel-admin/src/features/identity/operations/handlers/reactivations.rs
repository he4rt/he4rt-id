use accounts::User;
use identity_admin::actions::set_account_suspension;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::{ReactivateAccount, ReturnPage};
use super::operations::index;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    user: User,
    Query(filters): Query<ReturnPage>,
    Valid(_): Valid<ReactivateAccount>,
) -> laravel::Result<Redirect> {
    if !set_account_suspension(&actor, &user, false).await? {
        invalid!(confirmed => "A conta já está ativa ou mudou de estado. Atualize a lista.");
    }
    Ok(redirect!(index).with_query(filters).with("status", "Conta reativada."))
}

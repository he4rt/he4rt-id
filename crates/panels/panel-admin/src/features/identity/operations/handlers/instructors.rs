use accounts::User;
use identity_admin::actions::set_instructor;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::{CreateInstructor, DeleteInstructor, ReturnPage};
use super::operations::index;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    user: User,
    Query(filters): Query<ReturnPage>,
    Valid(_): Valid<CreateInstructor>,
) -> laravel::Result<Redirect> {
    if !set_instructor(&actor, &user, true).await? {
        invalid!(confirmed => "A conta já é instrutora. Atualize a lista.");
    }
    Ok(redirect!(index)
        .with_query(filters)
        .with("status", "Papel de instrutor concedido na Academy."))
}

pub async fn destroy(
    Authenticated(actor): Authenticated<User>,
    user: User,
    Query(filters): Query<ReturnPage>,
    Valid(_): Valid<DeleteInstructor>,
) -> laravel::Result<Redirect> {
    if !set_instructor(&actor, &user, false).await? {
        invalid!(confirmed => "A conta já não é instrutora. Atualize a lista.");
    }
    Ok(redirect!(index)
        .with_query(filters)
        .with("status", "Papel de instrutor removido na Academy."))
}

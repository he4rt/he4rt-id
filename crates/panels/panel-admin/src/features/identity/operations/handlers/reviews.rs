use accounts::User;
use identity::{Client, Decision};
use identity_admin::actions::review_application;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::{ReturnPage, ReviewClient};
use super::operations::index;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    client: Client,
    Query(mut filters): Query<ReturnPage>,
    Valid(input): Valid<ReviewClient>,
) -> laravel::Result<Redirect> {
    let (decision, notice) = match input.decision.as_str() {
        "approve" => (Decision::Approve, "Aplicação aprovada."),
        "reject" => (Decision::Reject, "Aplicação recusada."),
        "disable" => (Decision::Disable, "Aplicação desativada."),
        _ => invalid!(decision => "Escolha uma decisão válida."),
    };

    if !review_application(&actor, &client, decision).await? {
        invalid!(decision => "A aplicação mudou de estado. Confira a lista antes de decidir.");
    }
    filters.section = Some("clients".into());
    Ok(redirect!(index).with_query(filters).with("status", notice))
}

use accounts::User;
use identity_admin::actions::rotate_signing_key;
use laravel::prelude::*;
use laravel::validation::invalid;

use super::super::requests::RotateKey;
use super::operations::index;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    Valid(input): Valid<RotateKey>,
) -> laravel::Result<Redirect> {
    if !rotate_signing_key(&actor, &input.kid).await? {
        invalid!(kid => "Não foi possível confirmar a troca. Atualize a página e confira a chave ativa.");
    }
    Ok(redirect!(index)
        .with_query([("section", "keys")])
        .with("status", "Chave de assinatura substituída."))
}

use accounts::{User, UserPolicy};
use laravel::db;
use laravel::feature::{self, AnyFlag, Global, HasFeatures};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::{ChangeFlag, FlagChange};

pub async fn change_flag(actor: &User, input: ChangeFlag) -> laravel::Result<()> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    crate::ensure_auditable_store()?;

    let Some(flag) = feature::find(&input.name) else {
        invalid!(name => "Flag desconhecida.");
    };

    if !matches!(
        input.operation.as_str(),
        "activate" | "variant" | "deactivate" | "forget"
    ) {
        invalid!(operation => "Operação desconhecida.");
    }

    if input.user_id.is_some_and(|id| i64::try_from(id).is_err()) {
        invalid!(user_id => "Identificador de usuário inválido.");
    }

    db::transaction(async |_| {
        // Write the audit entry before Laravel updates its request-local feature cache.
        create!(FlagChange {
            actor_id: actor.id,
            user_id: input.user_id,
            name: &input.name,
            operation: &input.operation,
        })
        .await?;

        match input.user_id {
            None if flag.is_for::<Global>() => apply(&Global, flag, &input).await?,
            Some(id) if flag.is_for::<User>() => {
                let Some(user) = User::find(id).await? else {
                    invalid!(user_id => "O usuário selecionado não existe.");
                };
                apply(&user, flag, &input).await?;
            }
            _ => invalid!(user_id => "O destino não corresponde ao escopo da flag."),
        }

        Ok(())
    })
    .await
}

async fn apply(scope: &impl HasFeatures, flag: AnyFlag, input: &ChangeFlag) -> laravel::Result<()> {
    let features = scope.features();
    match (input.operation.as_str(), input.value.as_deref()) {
        ("activate", None) if !flag.is_rich() => features.activate(flag).await,
        ("deactivate", None) => features.deactivate(flag).await,
        ("forget", None) => features.forget(flag).await,
        ("variant", Some(raw)) if flag.is_rich() => {
            let Ok(value) = serde_json::from_str::<serde_json::Value>(raw) else {
                invalid!(value => "Informe uma variante em JSON válido.");
            };
            features.activate_with(flag, value).await
        }
        _ => invalid!(operation => "Operação ou valor inválido para esta flag."),
    }
}

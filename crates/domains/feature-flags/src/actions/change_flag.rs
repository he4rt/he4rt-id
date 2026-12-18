use accounts::{User, UserPolicy};
use laravel::db;
use laravel::feature::{self, AnyFlag, Global, HasFeatures};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use teams::Team;

use crate::{ChangeFlag, FlagChange, FlagTarget};

pub async fn change_flag(actor: &User, input: ChangeFlag) -> laravel::Result<FlagTarget> {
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
    if input.team_id.is_some_and(|id| i64::try_from(id).is_err()) {
        invalid!(team_id => "Identificador de equipe inválido.");
    }

    db::transaction(async |_| {
        // Write the audit entry before Laravel updates its request-local feature cache.
        create!(FlagChange {
            actor_id: actor.id,
            user_id: input.user_id,
            team_id: input.team_id,
            name: &input.name,
            operation: &input.operation,
        })
        .await?;

        match (input.user_id, input.team_id) {
            (None, None) if flag.is_for::<Global>() => {
                apply(&Global, flag, &input).await?;
                Ok(FlagTarget::Global)
            }
            (Some(id), None) if flag.is_for::<User>() => {
                let Some(user) = User::find(id).await? else {
                    invalid!(user_id => "O usuário selecionado não existe.");
                };
                apply(&user, flag, &input).await?;
                Ok(FlagTarget::User(id))
            }
            (None, Some(id)) if flag.is_for::<Team>() => {
                let Some(team) = db::table("teams").lock_for_update().find::<Team>(id).await? else {
                    invalid!(team_id => "A equipe selecionada não existe.");
                };
                apply(&team, flag, &input).await?;
                Ok(FlagTarget::Team(team.slug))
            }
            _ if input.team_id.is_some() || flag.is_for::<Team>() => {
                invalid!(team_id => "O destino não corresponde ao escopo da flag.");
            }
            _ => invalid!(user_id => "O destino não corresponde ao escopo da flag."),
        }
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

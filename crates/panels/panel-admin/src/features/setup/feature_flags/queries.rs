use accounts::User;
use feature_flags::queries::recent_changes;
use laravel::db::{self, col};
use laravel::feature::{self, Global, HasFeatures};
use std::collections::HashMap;

use super::data::{Flag, FlagsPage, Scope};

pub async fn list_flags(target: Option<String>) -> laravel::Result<FlagsPage> {
    feature_flags::ensure_auditable_store()?;
    let target = target.unwrap_or_default().trim().to_lowercase();
    let user = match target.parse::<u64>() {
        Ok(id) if i64::try_from(id).is_ok() => User::find(id).await?,
        _ if target.contains('@') && target.len() <= 255 => {
            User::query().filter(User::email.eq(&target)).first().await?
        }
        _ => None,
    };

    Ok(FlagsPage {
        flags: stored_flags(user.as_ref()).await?,
        target,
        selected_user: user.map(Into::into),
        changes: recent_changes().await?.into_iter().map(Into::into).collect(),
    })
}

async fn stored_flags(user: Option<&User>) -> laravel::Result<Vec<Flag>> {
    // Evaluating an unset flag here would enroll the user in an experiment just by viewing this page.
    let definitions = feature::defined().collect::<Vec<_>>();
    let names = definitions.iter().map(|flag| flag.name()).collect::<Vec<_>>();
    let global_key = Global.feature_key();
    let user_key = user.map(HasFeatures::feature_key);
    let mut scopes = vec![global_key.as_str()];
    if let Some(key) = &user_key {
        scopes.push(key.as_str());
    }
    let rows: Vec<(String, String, String)> = db::table(laravel::config().features.table.as_str())
        .filter(col("name").is_in(&names) & col("scope").is_in(&scopes))
        .select(["name", "scope", "value"])
        .get()
        .await?;
    let values: HashMap<_, _> = rows
        .iter()
        .map(|(name, scope, value)| ((name.as_str(), scope.as_str()), value))
        .collect();

    let mut flags = Vec::with_capacity(definitions.len());
    for flag in definitions {
        let (scope, key) = if flag.is_for::<Global>() {
            (Scope::Global("Global · Todos"), Some(&global_key))
        } else if flag.is_for::<User>() {
            (Scope::User("Usuário"), user_key.as_ref())
        } else {
            (Scope::Unsupported("Outro escopo"), None)
        };
        let value = key
            .and_then(|key| values.get(&(flag.name(), key.as_str())))
            .map(|raw| serde_json::from_str(raw))
            .transpose()?;
        flags.push(Flag {
            name: flag.name().to_owned(),
            scope,
            rich: flag.is_rich(),
            value,
        });
    }
    Ok(flags)
}

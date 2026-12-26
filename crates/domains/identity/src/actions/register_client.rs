use std::sync::LazyLock;

use accounts::User;
use laravel::db;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use regex::Regex;
use url::Url;

use crate::{Client, ClientPolicy, Credentials, NewClient};

pub async fn register_client(actor: &User, input: NewClient) -> laravel::Result<Credentials> {
    actor.authorize(ClientPolicy::publish, ()).await?;
    validate(&input)?;
    input.profile.validate()?;
    let (secret, secret_hash) = super::new_secret()?;
    let client_id = format!("app{}", hex::encode(rand::random::<[u8; 12]>()));
    db::transaction(async |_| {
        let Some(account) = db::table("users").lock_for_update().find::<User>(actor.id).await? else {
            invalid!(name => "Conta indisponível.");
        };
        if account.suspended_at.is_some() || account.identity_version != actor.identity_version {
            invalid!(name => "A sessão expirou. Entre novamente.");
        }
        let owner = crate::issuer::ensure_subject(actor.id).await?;
        if Client::query().filter(Client::owner.eq(&owner)).count().await? >= 20 {
            invalid!(name => "Você atingiu o limite de 20 aplicações.");
        }
        if Client::query()
            .filter(
                Client::owner.eq(&owner)
                    & Client::project.eq(&input.project)
                    & Client::environment.eq(&input.environment),
            )
            .exists()
            .await?
        {
            invalid!(name => "O projeto já tem um cliente nesse ambiente. Escolha outro nome ou ambiente.");
        }
        if Client::query()
            .filter(Client::callback.eq(&input.callback))
            .exists()
            .await?
        {
            invalid!(callback => "Este retorno já está cadastrado. Use outro endereço.");
        }
        create!(Client {
            client_id: &client_id,
            owner,
            project: input.project,
            name: input.name,
            callback: input.callback,
            environment: input.environment,
            description: input.profile.description,
            repository_url: input.profile.repository_url,
            landing_url: input.profile.landing_url,
            published: input.profile.published,
            status: "pending",
            secret_hash
        })
        .await
    })
    .await?;
    Ok(Credentials { client_id, secret })
}

fn validate(input: &NewClient) -> laravel::Result<()> {
    static NAME: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[\p{L}\p{M}\p{N} ._-]{2,60}$").unwrap());
    if !NAME.is_match(&input.name) || !NAME.is_match(&input.project) {
        invalid!(name => "Use de 2 a 60 caracteres no nome e no projeto, sem símbolos especiais.");
    }
    if !matches!(input.environment.as_str(), "sandbox" | "production") {
        invalid!(environment => "Escolha o ambiente de teste ou produção.");
    }
    if !valid_callback(&input.callback, &crate::issuer::origin()) {
        invalid!(callback => "Use um retorno HTTPS exato no domínio da aplicação, sem parâmetros ou fragmento.");
    }
    Ok(())
}

/// Only this application may use its own host, so no client can receive a code meant for the issuer.
fn valid_callback(value: &str, issuer: &str) -> bool {
    let (Ok(url), Ok(issuer)) = (Url::parse(value), Url::parse(issuer)) else {
        return false;
    };
    value.len() <= 500
        && value == url.as_str()
        && url.scheme() == "https"
        && url.query().is_none()
        && url.fragment().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && url
            .host_str()
            .is_some_and(|host| Some(host.trim_end_matches('.')) != issuer.host_str())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_canonical_third_party_https_callbacks() {
        let valid = |value| valid_callback(value, "https://id.he4rt.test");
        assert!(valid("https://clube.localhost:19990/retorno"));
        for value in [
            "https://id.he4rt.test/callback",
            "https://id.he4rt.test.:8443/retorno",
            "http://clube.test/r",
            "https://clube.test/r?next=x",
            "https://clube.test/r#",
            "https://clube.test/a/../r",
            "https://user@clube.test/r",
            "https://clube.test:443/r",
        ] {
            assert!(!valid(value), "{value}");
        }
    }
}

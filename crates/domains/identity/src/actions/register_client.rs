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
    let Some(owner) = integration_he4rt::subject(actor.id, true).await? else {
        invalid!(name => "Entre novamente para criar a aplicação.");
    };
    let client_id = format!("app{}", hex::encode(rand::random::<[u8; 12]>()));
    let client = db::transaction(async |_| {
        let Some(account) = db::table("users").lock_for_update().find::<User>(actor.id).await? else {
            invalid!(name => "Conta indisponível.");
        };
        if account.suspended_at.is_some() || account.identity_version != actor.identity_version {
            invalid!(name => "A sessão expirou. Entre novamente.");
        }
        if Client::query().filter(Client::owner.eq(&owner)).count().await? >= 20 {
            invalid!(name => "Você atingiu o limite de 20 aplicações deste piloto.");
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
            client_id,
            owner,
            project: input.project,
            name: input.name,
            callback: input.callback,
            environment: input.environment,
            status: "creating"
        })
        .await
    })
    .await?;
    super::provision::provision(&client, "creating", "pending").await
}

fn validate(input: &NewClient) -> laravel::Result<()> {
    static NAME: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[\p{L}\p{M}\p{N} ._-]{2,60}$").unwrap());
    if !NAME.is_match(&input.name) || !NAME.is_match(&input.project) {
        invalid!(name => "Use de 2 a 60 caracteres no nome e no projeto, sem símbolos especiais.");
    }
    if !matches!(input.environment.as_str(), "sandbox" | "production") {
        invalid!(environment => "Escolha o ambiente de teste ou produção.");
    }
    if !valid_callback(&input.callback) {
        invalid!(callback => "Use um retorno HTTPS exato no domínio da aplicação, sem parâmetros ou fragmento.");
    }
    Ok(())
}

fn valid_callback(value: &str) -> bool {
    let Ok(url) = Url::parse(value) else { return false };
    value.len() <= 500
        && value == url.as_str()
        && url.scheme() == "https"
        && url.query().is_none()
        && url.fragment().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && url.host_str().is_some_and(|host| {
            !matches!(
                host.trim_end_matches('.'),
                "id.he4rt.localhost"
                    | "academy.he4rt.localhost"
                    | "conf.he4rt.localhost"
                    | "developers.he4rt.localhost"
            )
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_canonical_third_party_https_callbacks() {
        assert!(valid_callback("https://clube.localhost:19990/retorno"));
        for value in [
            "https://id.he4rt.localhost.:19443/retorno",
            "https://academy.he4rt.localhost/",
            "http://clube.test/r",
            "https://clube.test/r?next=x",
            "https://clube.test/r#",
            "https://clube.test/a/../r",
            "https://user@clube.test/r",
            "https://clube.test:443/r",
        ] {
            assert!(!valid_callback(value), "{value}");
        }
    }
}

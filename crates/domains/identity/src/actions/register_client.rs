use std::sync::LazyLock;

use accounts::User;
use laravel::db;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use regex::Regex;
use url::Url;

use crate::models::SANDBOX;
use crate::{Client, ClientPolicy, Credentials, NewClient};

pub async fn register_client(actor: &User, input: NewClient) -> laravel::Result<(Client, Credentials)> {
    actor.authorize(ClientPolicy::publish, ()).await?;
    validate_registration(&input)?;
    input.profile.validate()?;
    let (secret, secret_hash) = super::new_secret()?;
    let client_id = format!("app{}", hex::encode(rand::random::<[u8; 12]>()));
    let client = db::transaction(async |_| {
        let Some(account) = db::table("users").lock_for_update().find::<User>(actor.id).await? else {
            invalid!(name => "Conta indisponível.");
        };
        if account.suspended_at.is_some() || account.identity_version != actor.identity_version {
            invalid!(name => "A sessão expirou. Entre novamente.");
        }
        let owner = crate::issuer::ensure_subject(actor.id).await?;
        if Client::query().filter(Client::owner.eq(&owner)).count().await? >= Client::PER_OWNER_LIMIT {
            invalid!(name => format!("Você atingiu o limite de {} aplicações. Desativar uma aplicação não libera uma vaga.", Client::PER_OWNER_LIMIT));
        }
        let project = input.project.as_ref().unwrap_or(&input.name);
        if Client::query()
            .filter(
                Client::owner.eq(&owner)
                    & Client::project.eq(project)
                    & Client::environment.eq(&input.environment),
            )
            .exists()
            .await?
        {
            if input.project.is_some() {
                invalid!(project => "Este projeto já tem uma aplicação neste ambiente. Escolha outro projeto ou ambiente.");
            }
            invalid!(name => "Este nome já identifica um projeto neste ambiente. Altere o nome, informe outro projeto ou escolha outro ambiente.");
        }
        let is_sandbox = input.environment == SANDBOX;
        if !is_sandbox
            && Client::query()
                .filter(Client::callback.eq(&input.callback) & Client::environment.eq(&input.environment))
                .exists()
                .await?
        {
            invalid!(callback => "Este retorno já está cadastrado. Use outro endereço.");
        }
        create!(Client {
            client_id: &client_id,
            owner,
            project: project.clone(),
            name: input.name,
            callback: input.callback,
            environment: input.environment,
            description: input.profile.description,
            repository_url: input.profile.repository_url,
            landing_url: input.profile.landing_url,
            published: input.profile.published,
            status: if is_sandbox { "active" } else { "pending" },
            secret_hash
        })
        .await
    })
    .await?;
    Ok((client, Credentials { client_id, secret }))
}

pub fn validate_registration(input: &NewClient) -> laravel::Result<()> {
    static NAME: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[\p{L}\p{M}\p{N} ._-]{2,60}$").unwrap());
    if !NAME.is_match(&input.name) {
        invalid!(name => "Use de 2 a 60 caracteres no nome, sem símbolos especiais.");
    }
    if input.project.as_ref().is_some_and(|project| !NAME.is_match(project)) {
        invalid!(project => "Use de 2 a 60 caracteres no projeto, sem símbolos especiais.");
    }
    if !matches!(input.environment.as_str(), SANDBOX | "production") {
        invalid!(environment => "Escolha o ambiente de teste ou produção.");
    }
    if let Err(reason) = check_callback(&input.callback, &input.environment, &crate::issuer::origin()) {
        invalid!(callback => reason);
    }
    Ok(())
}

const INEXACT: &str = "Use um retorno HTTPS exato no domínio da aplicação, sem parâmetros ou fragmento.";
const NO_PATH: &str = "Inclua o caminho da URL. Se o retorno fica na raiz, termine o endereço com uma barra.";
const NOT_LOCAL: &str = "Use HTTPS. Sem ele, só valem localhost, 127.0.0.1 e domínios .test, no ambiente de teste.";

fn check_callback(value: &str, environment: &str, issuer: &str) -> Result<(), &'static str> {
    let (Ok(url), Ok(issuer)) = (Url::parse(value), Url::parse(issuer)) else {
        return Err(INEXACT);
    };
    let is_plain = url.query().is_none()
        && url.fragment().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && value.len() <= 500;
    if !is_plain {
        return Err(INEXACT);
    }
    match url.scheme() {
        "https" => {}
        "http" if environment == SANDBOX && is_local(&url) => {}
        "http" => return Err(NOT_LOCAL),
        _ => return Err(INEXACT),
    }
    if reaches_issuer(&url, &issuer) {
        return Err(INEXACT);
    }
    if url.as_str().strip_suffix('/') == Some(value) {
        return Err(NO_PATH);
    }
    if value != url.as_str() {
        return Err(INEXACT);
    }
    Ok(())
}

fn is_local(url: &Url) -> bool {
    is_loopback(url) || url.host_str().is_some_and(|host| host.ends_with(".test"))
}

fn is_loopback(url: &Url) -> bool {
    matches!(url.host_str(), Some("localhost" | "127.0.0.1"))
}

/// No client can receive a code meant for the issuer. Local names share one machine, where the port sets servers apart.
fn reaches_issuer(url: &Url, issuer: &Url) -> bool {
    if is_loopback(url) && is_loopback(issuer) {
        return url.port_or_known_default() == issuer.port_or_known_default();
    }
    url.host_str().map(|host| host.trim_end_matches('.')) == issuer.host_str()
}

#[cfg(test)]
mod tests {
    use super::*;

    const ISSUER: &str = "https://id.he4rt.test";

    #[test]
    fn only_canonical_third_party_https_callbacks() {
        for environment in ["sandbox", "production"] {
            let check = |value| check_callback(value, environment, ISSUER);
            assert_eq!(check("https://clube.localhost:19990/retorno"), Ok(()));
            assert_eq!(check("https://clube.test/"), Ok(()));
            assert_eq!(check("https://clube.test"), Err(NO_PATH));
            assert_eq!(check("http://clube.example/r"), Err(NOT_LOCAL));
            for value in [
                "https://id.he4rt.test/callback",
                "https://id.he4rt.test.:8443/retorno",
                "https://clube.test/r?next=x",
                "https://clube.test/r#",
                "https://clube.test/a/../r",
                "https://user@clube.test/r",
                "https://clube.test:443/r",
                "ftp://localhost/r",
            ] {
                assert_eq!(check(value), Err(INEXACT), "{value}");
            }
        }
    }

    #[test]
    fn plain_http_reaches_only_the_developer_machine_in_tests() {
        for value in [
            "http://localhost:3000/retorno",
            "http://127.0.0.1:3000/retorno",
            "http://clube.test/retorno",
        ] {
            assert_eq!(check_callback(value, "sandbox", ISSUER), Ok(()), "{value}");
            assert_eq!(check_callback(value, "production", ISSUER), Err(NOT_LOCAL), "{value}");
        }
        for value in [
            "http://localhost.clube.example/r",
            "http://127.0.0.1.clube.example/r",
            "http://192.168.0.10:3000/r",
            "http://clubetest/r",
            "http://clube.test.example/r",
            "http://0.0.0.0:3000/r",
        ] {
            assert_eq!(check_callback(value, "sandbox", ISSUER), Err(NOT_LOCAL), "{value}");
        }
        assert_eq!(
            check_callback("http://localhost@clube.test/r", "sandbox", ISSUER),
            Err(INEXACT)
        );
        assert_eq!(
            check_callback("http://id.he4rt.test/r", "sandbox", ISSUER),
            Err(INEXACT)
        );
    }

    #[test]
    fn a_local_issuer_keeps_its_own_port() {
        let check = |value| check_callback(value, "sandbox", "http://localhost:8000");
        assert_eq!(check("http://localhost:3000/retorno"), Ok(()));
        assert_eq!(check("http://localhost:8000/callback"), Err(INEXACT));
        assert_eq!(check("http://127.0.0.1:8000/callback"), Err(INEXACT));
    }
}

use accounts::User;
use identity::{NewClient, actions, issuer::origin};
use laravel::crypt;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, JsonSchema)]
#[serde(deny_unknown_fields)]
pub struct Draft {
    name: String,
    project: Option<String>,
    /// sandbox para testes locais ou production para produção.
    environment: String,
    /// URL de retorno exata, incluindo o caminho.
    callback: String,
}

#[derive(Serialize, Deserialize)]
struct Invitation {
    owner: u64,
    expires: i64,
    draft: Draft,
}

impl Draft {
    pub(crate) fn link(self, user: &User) -> Result<String, &'static str> {
        let registration = NewClient {
            name: self.name.clone(),
            project: self.project.clone().unwrap_or_else(|| self.name.clone()),
            callback: self.callback.clone(),
            environment: self.environment.clone(),
            profile: Default::default(),
        };
        actions::validate_registration(&registration)
            .map_err(|_| "Confira nome, projeto, ambiente e URL de retorno. Consulte /docs/apps/registro.md.")?;
        let draft = crypt::encrypt(Invitation {
            owner: user.id,
            expires: crate::now() + 900,
            draft: self,
        })
        .map_err(|_| "Não foi possível preparar o cadastro.")?;
        let query = url::form_urlencoded::Serializer::new(String::new())
            .append_pair("draft", &draft)
            .finish();
        Ok(format!("{}/app/developers/create?{query}", origin()))
    }

    pub fn open(user: &User, value: &str) -> Option<Self> {
        let invite: Invitation = crypt::decrypt(value).ok()?;
        (invite.owner == user.id && invite.expires > crate::now()).then_some(invite.draft)
    }
}

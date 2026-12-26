use accounts::User;
use laravel::auth::{Access, policy};
use laravel::model::model;

#[model(table = "identity_clients")]
pub struct Client {
    pub id: u64,
    pub client_id: String,
    pub owner: String,
    #[default]
    pub project: String,
    pub name: String,
    pub callback: String,
    #[default]
    pub environment: String,
    pub status: String,
    pub description: Option<String>,
    pub repository_url: Option<String>,
    pub landing_url: Option<String>,
    #[default]
    pub published: bool,
    #[serde(skip)]
    pub secret_hash: Option<String>,
}

/// Test applications sign in without a review, so every screen must say what they are.
pub(crate) const SANDBOX: &str = "sandbox";

impl Client {
    pub const PER_OWNER_LIMIT: u64 = 20;

    pub fn status_label(&self) -> &'static str {
        match self.status.as_str() {
            "active" => "Ativa",
            "pending" => "Em análise",
            "disabled" => "Desativada",
            "rejected" => "Recusada",
            "creating" => "Cadastrando",
            "rotating" => "Trocando segredo",
            _ => "Indisponível",
        }
    }

    pub fn is_sandbox(&self) -> bool {
        self.environment == SANDBOX
    }
}

pub struct ClientPolicy;

#[policy]
impl ClientPolicy {
    pub fn connections(user: &User) -> bool {
        accounts::identity::enabled() && user.suspended_at.is_none()
    }

    pub fn publish(user: &User) -> bool {
        accounts::identity::enabled() && user.suspended_at.is_none()
    }

    pub async fn manage(user: &User, client: &Client) -> laravel::Result<Access> {
        if Self::publish(user) && crate::queries::subject(user.id).await?.as_deref() == Some(&client.owner) {
            return Ok(Access::allow());
        }
        Ok(Access::deny("Aplicação indisponível."))
    }
}

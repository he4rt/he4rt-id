use identity::Client;
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OperationsPage {
    pub summary: Summary,
    pub operator: String,
    pub section: Section,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub accounts: u64,
    pub suspended: u64,
    pub pending: u64,
    pub active: u64,
}

#[derive(Serialize)]
#[serde(tag = "value", content = "data", rename_all = "lowercase")]
pub enum Section {
    Accounts(Directory<Member>),
    Clients(Directory<Application>),
    Activity(Directory<SignIn>),
    Audit(Directory<Change>),
    Keys(SigningKey),
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Directory<T> {
    pub filters: Filters,
    pub rows: Vec<T>,
    pub search: String,
    pub state: String,
    pub page: u64,
    pub page_size: u64,
    pub total: u64,
}

#[derive(Default, Serialize)]
pub struct Filters {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub publisher: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client: Option<String>,
}

#[derive(Serialize)]
pub struct Publisher {
    pub id: u64,
    pub name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Member {
    pub id: u64,
    pub name: String,
    pub email: String,
    pub admin: bool,
    pub suspended: bool,
    pub can_suspend: bool,
}

#[derive(Serialize)]
pub struct Label {
    pub value: String,
    pub label: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Application {
    id: u64,
    client_id: String,
    name: String,
    owner: String,
    publisher: Option<Publisher>,
    project: String,
    callback: String,
    environment: Label,
    status: Label,
}

impl Application {
    pub fn new(client: Client, publisher: Option<Publisher>) -> Self {
        Self {
            id: client.id,
            client_id: client.client_id,
            name: client.name,
            owner: client.owner,
            publisher,
            project: client.project,
            callback: client.callback,
            environment: Label {
                label: match client.environment.as_str() {
                    "production" => "Produção",
                    "sandbox" => "Teste",
                    _ => "Outro",
                },
                value: client.environment,
            },
            status: Label {
                label: match client.status.as_str() {
                    "active" => "Ativa",
                    "pending" => "Em análise",
                    "rejected" => "Recusada",
                    "disabled" => "Desativada",
                    _ => "Processando",
                },
                value: client.status,
            },
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SignIn {
    pub id: u64,
    pub account: u64,
    pub client_id: String,
    pub action: String,
    pub at: Timestamp,
}

#[derive(Serialize)]
pub struct Change {
    pub id: u64,
    pub actor: Option<u64>,
    pub operation: Label,
    pub target: String,
    pub at: Timestamp,
}

impl From<identity_admin::IdentityAudit> for Change {
    fn from(change: identity_admin::IdentityAudit) -> Self {
        Self {
            id: change.id,
            actor: change.actor_id,
            operation: Label {
                label: match change.operation.as_str() {
                    "account.suspended" => "Conta suspensa",
                    "account.reactivated" => "Conta reativada",
                    "admin.granted" => "Acesso administrativo concedido",
                    "admin.revoked" => "Acesso administrativo removido",
                    "client.approved" => "Aplicação aprovada",
                    "client.rejected" => "Aplicação recusada",
                    "client.disabled" => "Aplicação desativada",
                    "key.requested" => "Troca de chave solicitada",
                    "key.rotated" => "Chave de assinatura substituída",
                    "key.unconfirmed" => "Troca de chave sem confirmação",
                    _ => "Outra operação",
                },
                value: change.operation,
            },
            target: change.target,
            at: change.created_at,
        }
    }
}

#[derive(Serialize)]
pub struct SigningKey {
    pub kid: String,
    pub keys: usize,
}

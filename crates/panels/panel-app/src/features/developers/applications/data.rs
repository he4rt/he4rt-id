use crate::shared::data::{Account, ProjectInfo};
use identity::Client;
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Directory {
    pub account: Account,
    pub issuer: String,
    pub applications: Vec<Application>,
    pub activity: Vec<Entry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Application {
    id: u64,
    client_id: String,
    project: String,
    name: String,
    environment: String,
    callback: String,
    status: String,
    profile: ProjectInfo,
    published: bool,
}

impl From<Client> for Application {
    fn from(client: Client) -> Self {
        Self {
            profile: ProjectInfo::from(&client),
            published: client.published,
            id: client.id,
            client_id: client.client_id,
            project: client.project,
            name: client.name,
            environment: client.environment,
            callback: client.callback,
            status: client.status,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: u64,
    pub client_id: String,
    pub action: String,
    pub occurred_at: Timestamp,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicApplication {
    pub app_name: String,
    pub profile: ProjectInfo,
}

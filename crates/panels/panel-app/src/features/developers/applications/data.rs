use crate::shared::data::{Account, ProjectInfo};
use identity::{Activity, Client};
use laravel::time::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplicationsPage {
    pub account: Account,
    pub issuer: String,
    pub applications: Vec<Application>,
    pub limit: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateApplicationPage {
    pub account: Account,
    pub issuer: String,
    pub count: usize,
    pub limit: u64,
    pub draft: Option<identity_mcp::Draft>,
    pub draft_unavailable: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApplicationPage {
    pub account: Account,
    pub issuer: String,
    pub application: Application,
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
    status_label: &'static str,
    profile: ProjectInfo,
    published: bool,
}

impl From<Client> for Application {
    fn from(client: Client) -> Self {
        Self {
            profile: ProjectInfo::from(&client),
            status_label: client.status_label(),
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
    id: u64,
    action: String,
    occurred_at: Timestamp,
}

impl TryFrom<Activity> for Entry {
    type Error = laravel::Error;

    fn try_from(event: Activity) -> laravel::Result<Self> {
        Ok(Self {
            id: event.id,
            action: event.action,
            occurred_at: Timestamp::from_second(event.occurred_at)?,
        })
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicApplication {
    pub app_name: String,
    pub sandbox: bool,
    pub profile: ProjectInfo,
}

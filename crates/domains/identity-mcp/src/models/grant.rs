use laravel::model::model;

#[model(table = "mcp_grants")]
pub struct Grant {
    pub id: u64,
    pub user_id: u64,
    pub identity_version: i64,
    pub agent: String,
    pub client_hash: String,
    pub redirect_uri: String,
    pub resource: String,
    pub edit_apps: bool,
    pub revoke_connections: bool,
    pub flow: String,
    #[serde(skip)]
    pub code_hash: String,
    #[serde(skip)]
    pub challenge: String,
    #[serde(skip)]
    pub access_hash: Option<String>,
    pub access_until: i64,
    pub expires: i64,
}

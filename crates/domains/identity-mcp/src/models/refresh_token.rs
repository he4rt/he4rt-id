use laravel::model::model;

#[model(table = "mcp_refresh_tokens")]
pub struct RefreshToken {
    pub id: u64,
    pub grant_id: u64,
    #[serde(skip)]
    pub hash: String,
    pub spent: bool,
}

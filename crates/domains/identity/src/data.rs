use serde::Serialize;
pub struct NewClient {
    pub name: String,
    pub project: String,
    pub callback: String,
    pub environment: String,
}

#[derive(Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Credentials {
    pub client_id: String,
    pub secret: String,
}

use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResetLink {
    pub email: String,
    pub token: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Confirmation<'a> {
    pub tx: &'a str,
    pub application: String,
    pub destination: String,
    pub email: &'a str,
    pub reauth: bool,
}

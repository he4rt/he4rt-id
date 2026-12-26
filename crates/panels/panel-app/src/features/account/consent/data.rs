#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Confirmation<'a> {
    pub tx: &'a str,
    pub application: String,
    pub destination: String,
    pub email: &'a str,
    pub reauth: bool,
    pub sandbox: bool,
}

#[derive(serde::Serialize)]
pub struct AgentConfirmation<'a> {
    pub answered: bool,
    pub flow: &'a str,
    pub agent: &'a str,
    pub destination: &'a str,
    pub email: &'a str,
}

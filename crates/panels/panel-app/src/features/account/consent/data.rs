#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Confirmation<'a> {
    pub tx: &'a str,
    pub application: String,
    pub destination: String,
    pub email: &'a str,
    pub reauth: bool,
    pub sandbox: bool,
    pub shared: Shared<'a>,
    pub email_withheld: bool,
}

/// The account data that the application asks for, as it will receive it.
#[derive(serde::Serialize)]
pub struct Shared<'a> {
    pub name: Option<&'a str>,
    pub email: Option<&'a str>,
}

#[derive(serde::Serialize)]
pub struct Address<'a> {
    pub tx: &'a str,
    pub application: String,
    pub email: &'a str,
}

#[derive(serde::Serialize)]
pub struct AgentConfirmation<'a> {
    pub answered: bool,
    pub flow: &'a str,
    pub agent: &'a str,
    pub destination: &'a str,
    pub email: &'a str,
}

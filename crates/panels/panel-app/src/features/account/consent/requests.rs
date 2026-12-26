use identity::ClientPolicy;

#[laravel::query]
pub struct Flow {
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub tx: Option<String>,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::connections))]
pub struct Decide {
    #[validate(regex(r"\A(allow|deny|reauth)\z"))]
    pub choice: String,
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub tx: String,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::connections))]
pub struct AuthorizeAgent {
    #[validate(regex(r"\A(allow|deny)\z"))]
    pub choice: String,
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub flow: String,
    pub edit_apps: Option<bool>,
    pub revoke_connections: Option<bool>,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::connections))]
pub struct RevokeAgent {}

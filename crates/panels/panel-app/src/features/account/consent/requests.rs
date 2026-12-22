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

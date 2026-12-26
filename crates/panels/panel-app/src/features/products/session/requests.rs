#[laravel::query]
pub struct BeginSession {
    #[validate(one_of(["login", "none", "consent"]))]
    pub prompt: Option<String>,
    #[validate(one_of(["0"]))]
    pub max_age: Option<String>,
}

#[laravel::query]
pub struct FinishSession {
    #[validate(regex(r"\A[A-Za-z0-9]{43}\z"))]
    pub state: Option<String>,
    pub code: Option<String>,
    pub error: Option<String>,
}

// Leaving a product never needs the ID's session. A browser without a session has nothing to end.
#[laravel::input]
#[validate(anyone)]
pub struct EndSession {}

#[laravel::input]
#[validate(authenticated)]
pub struct SendVerificationLink {
    /// The sign-in that waits for the address.
    #[validate(regex(r"\A[A-Za-z0-9_-]{43}\z"))]
    pub tx: Option<String>,
}

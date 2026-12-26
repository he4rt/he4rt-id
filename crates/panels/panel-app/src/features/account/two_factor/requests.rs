use serde_json::Value;

#[laravel::input]
#[validate(anyone)]
pub struct CreateLoginChallenge {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."), max_length(255))]
    pub email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct CreatePasskeySession {
    #[validate(required)]
    pub credential: Value,
    pub remember: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateChallenge {}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateVerification {
    #[validate(required)]
    pub credential: Value,
    pub remember: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct RedeemCode {
    #[validate(bail, required.message("Informe o código de recuperação."), max_length(64).message("Informe um código por vez."))]
    pub code: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateTotpChallenge {}

#[laravel::input]
#[validate(authenticated)]
pub struct VerifyCode {
    #[validate(bail, required.message("Informe o código."), digits(6).message("Informe os seis dígitos do código."))]
    pub code: String,
    pub remember: bool,
}

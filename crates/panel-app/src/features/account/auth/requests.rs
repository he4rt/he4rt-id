use app::domains::accounts::User;
use laravel::hash::Password;

#[laravel::input]
#[validate(anyone)]
pub struct CreateSession {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
    #[validate(required.message("Informe sua senha."))]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteSession {}

#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct CreateRegistration {
    #[validate(bail, required.message("Informe seu nome."), max_length(255).message("Use até 255 caracteres."))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(
        bail,
        required.message("Informe seu e-mail."),
        email.message("Informe um e-mail válido."),
        max_length(255).message("Use até 255 caracteres."),
        unique(User::email).message("Este e-mail já tem uma conta.")
    )]
    pub email: String,
    #[validate(
        bail,
        required.message("Informe uma senha."),
        password.message("Use pelo menos 8 caracteres."),
        confirmed.message("As senhas precisam ser iguais.")
    )]
    pub password: Password,
}

#[laravel::input]
#[validate(anyone)]
pub struct CreatePasswordResetLink {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
}

#[laravel::query]
pub struct EditPassword {
    #[default]
    pub email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct UpdatePassword {
    #[validate(required)]
    pub token: String,
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe seu e-mail."), email.message("Informe um e-mail válido."))]
    pub email: String,
    #[validate(
        bail,
        required.message("Informe uma nova senha."),
        password.message("Use pelo menos 8 caracteres."),
        confirmed.message("As senhas precisam ser iguais.")
    )]
    pub password: Password,
}

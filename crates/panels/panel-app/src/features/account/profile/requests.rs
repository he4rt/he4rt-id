use accounts::User;
use laravel::hash::Password;

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateProfile {
    #[validate(bail, required.message("Informe seu nome."), max_length(255).message("Use até 255 caracteres."))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(
        bail,
        required.message("Informe seu e-mail."),
        email.message("Informe um e-mail válido."),
        max_length(255).message("Use até 255 caracteres."),
        unique(User::email, ignore = user).message("Este e-mail já tem uma conta.")
    )]
    pub email: String,
    #[validate(bail, required.message("Informe sua senha atual."), current_password.message("Senha atual incorreta."))]
    pub current_password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePassword {
    #[validate(bail, required.message("Informe sua senha atual."), current_password.message("Senha atual incorreta."))]
    pub current_password: Password,
    #[validate(
        bail,
        required.message("Informe uma nova senha."),
        password.message("Use pelo menos 8 caracteres."),
        confirmed.message("As senhas precisam ser iguais.")
    )]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteDevice {}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteSessions {}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateAvatar {
    #[validate(required, one_of(["initials", "heart", "code", "rocket", "cat"]).message("Escolha um dos avatares disponíveis."))]
    pub avatar: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteFactor {}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateRecoveryCodes {}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateToken {
    #[validate(bail, required.message("Informe um nome para o token."), max_length(60).message("Use até 60 caracteres."))]
    pub name: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteToken {}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteOtherSessions {
    #[validate(required.message("Informe sua senha atual."))]
    pub password: Password,
}

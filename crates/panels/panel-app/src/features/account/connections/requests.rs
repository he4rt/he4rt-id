use identity::ClientPolicy;

#[laravel::input]
#[validate(authorize(ClientPolicy::connections))]
pub struct RevokeAccess {
    #[validate(accepted.message("Confirme a retirada de acesso."))]
    pub confirmed: bool,
}

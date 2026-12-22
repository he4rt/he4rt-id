use identity::ClientPolicy;

#[laravel::input]
#[validate(authorize(ClientPolicy::connections))]
pub struct RevokeAccess {
    #[validate(regex(r"\A[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\z"))]
    pub generation: String,
    #[validate(accepted.message("Confirme a retirada de acesso."))]
    pub confirmed: bool,
}

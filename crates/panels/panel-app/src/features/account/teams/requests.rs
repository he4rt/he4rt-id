use teams::{TeamDetails, TeamPolicy};

#[laravel::input]
#[validate(authenticated)]
pub struct CreateTeam {
    #[validate(bail, required.message("Informe o nome da equipe."), max_length(80).message("Use até 80 caracteres."))]
    name: String,
    #[validate(bail, required.message("Informe o identificador."), max_length(63).message("Use até 63 caracteres."))]
    slug: String,
    #[validate(required.message("Escolha uma cor."))]
    color: String,
}

impl From<CreateTeam> for TeamDetails {
    fn from(input: CreateTeam) -> Self {
        Self {
            name: input.name,
            slug: input.slug,
            color: input.color,
        }
    }
}

#[laravel::input]
#[validate(authorize(TeamPolicy::manage, route))]
pub struct UpdateTeam {
    #[validate(bail, required.message("Informe o nome da equipe."), max_length(80).message("Use até 80 caracteres."))]
    name: String,
    #[validate(bail, required.message("Informe o identificador."), max_length(63).message("Use até 63 caracteres."))]
    slug: String,
    #[validate(required.message("Escolha uma cor."))]
    color: String,
}

impl From<UpdateTeam> for TeamDetails {
    fn from(input: UpdateTeam) -> Self {
        Self {
            name: input.name,
            slug: input.slug,
            color: input.color,
        }
    }
}

#[laravel::input]
#[validate(authorize(TeamPolicy::manage, route))]
pub struct DeleteTeam {}

#[laravel::input]
#[validate(authorize(TeamPolicy::manage, route))]
pub struct CreateMember {
    #[transform(lowercase)]
    #[validate(bail, required.message("Informe o e-mail do membro."), email.message("Informe um e-mail válido."), max_length(255))]
    pub email: String,
}

#[laravel::input]
#[validate(authorize(TeamPolicy::manage, route))]
pub struct DeleteMember {
    #[validate(required)]
    pub user_id: u64,
}

#[laravel::input]
#[validate(authorize(TeamPolicy::manage, route))]
pub struct CreateOwnership {
    #[validate(required)]
    pub user_id: u64,
}

#[laravel::input]
#[validate(authorize(TeamPolicy::view, route))]
pub struct UpdateCurrentTeam {}

#[laravel::input]
#[validate(authorize(TeamPolicy::view, route))]
pub struct DeleteMembership {}

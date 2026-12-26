use identity::{ClientPolicy, ClientProfile, NewClient};

#[laravel::query]
pub struct Registration {
    pub draft: Option<String>,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::publish))]
pub struct CreateApplication {
    #[validate(bail, required.message("Informe o nome da aplicação."), max_length(60).message("Use até 60 caracteres."))]
    name: String,
    #[validate(max_length(60).message("Use até 60 caracteres no projeto."))]
    project: Option<String>,
    #[validate(required, one_of(["production","sandbox"]).message("Escolha o ambiente."))]
    environment: String,
    #[validate(bail,required.message("Informe a URL de retorno."),max_length(500).message("Use até 500 caracteres."))]
    callback: String,
    #[validate(max_length(500).message("Use até 500 caracteres."))]
    description: Option<String>,
    #[validate(bail, max_length(2048), url("https").message("Informe um link HTTPS válido."))]
    repository_url: Option<String>,
    #[validate(bail, max_length(2048), url("https").message("Informe um link HTTPS válido."))]
    landing_url: Option<String>,
    published: Option<bool>,
}

impl From<CreateApplication> for NewClient {
    fn from(input: CreateApplication) -> Self {
        Self {
            project: input.project.unwrap_or_else(|| input.name.clone()),
            name: input.name,
            environment: input.environment,
            callback: input.callback,
            profile: ClientProfile {
                description: input.description,
                repository_url: input.repository_url,
                landing_url: input.landing_url,
                published: input.published.unwrap_or(false),
            },
        }
    }
}

#[laravel::input]
#[validate(authorize(ClientPolicy::manage, route))]
pub struct DisableApplication {
    #[validate(accepted.message("Confirme a desativação."))]
    pub confirmed: bool,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::manage, route))]
pub struct RotateSecret {
    #[validate(accepted.message("Confirme a troca de segredo."))]
    pub confirmed: bool,
}

#[laravel::input]
#[validate(authorize(ClientPolicy::manage, route))]
pub struct UpdateProfile {
    #[validate(max_length(500).message("Use até 500 caracteres."))]
    description: Option<String>,
    #[validate(bail, max_length(2048), url("https").message("Informe um link HTTPS válido."))]
    repository_url: Option<String>,
    #[validate(bail, max_length(2048), url("https").message("Informe um link HTTPS válido."))]
    landing_url: Option<String>,
    published: Option<bool>,
}

impl From<UpdateProfile> for ClientProfile {
    fn from(input: UpdateProfile) -> Self {
        Self {
            description: input.description,
            repository_url: input.repository_url,
            landing_url: input.landing_url,
            published: input.published.unwrap_or(false),
        }
    }
}

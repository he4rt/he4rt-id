use accounts::UserPolicy;
use laravel::time::civil::Date;
use serde::Serialize;

#[laravel::query]
pub struct ListOperations {
    #[default]
    #[validate(max_length(120))]
    pub q: String,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
    #[validate(one_of(["accounts", "clients", "activity", "audit", "keys"]))]
    pub section: Option<String>,
    #[validate(one_of(["all", "suspended", "active", "pending", "disabled", "rejected"]))]
    pub state: Option<String>,
    pub publisher: Option<String>,
    #[validate(max_length(120))]
    pub client: Option<String>,
    #[validate(max_length(120))]
    pub operation: Option<String>,
    #[validate(max_length(32))]
    pub actor: Option<String>,
    #[validate(max_length(128))]
    pub target: Option<String>,
    pub from: Option<Date>,
    pub to: Option<Date>,
}

#[laravel::query]
#[derive(Serialize)]
pub struct ReturnPage {
    #[validate(max_length(120))]
    pub q: Option<String>,
    #[validate(min_value(1))]
    pub page: Option<u32>,
    #[validate(one_of(["accounts", "clients"]))]
    pub section: Option<String>,
    #[validate(one_of(["all", "suspended", "active", "pending", "disabled", "rejected"]))]
    pub state: Option<String>,
    pub publisher: Option<String>,
    #[validate(max_length(120))]
    pub client: Option<String>,
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage_suspension, route))]
pub struct SuspendAccount {
    #[validate(accepted.message("Confirme a suspensão da conta."))]
    pub confirmed: bool,
}

#[laravel::input]
#[validate(authorize(UserPolicy::manage_suspension, route))]
pub struct ReactivateAccount {
    #[validate(accepted.message("Confirme a reativação da conta."))]
    pub confirmed: bool,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct ReviewClient {
    #[validate(accepted.message("Confirme a decisão sobre a aplicação."))]
    pub confirmed: bool,
    #[validate(required, one_of(["approve", "reject", "disable"]))]
    pub decision: String,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct RotateKey {
    #[validate(accepted.message("Confirme a troca da chave de assinatura."))]
    pub confirmed: bool,
    #[validate(bail, required, max_length(128))]
    pub kid: String,
}

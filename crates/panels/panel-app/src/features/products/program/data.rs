use products::{Member, Role};
use serde::Serialize;

use crate::shared::product::Visit;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgramPage {
    product: &'static str,
    member: Option<Membership>,
    notice: Option<&'static str>,
    demonstration: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Membership {
    role: Role,
    role_label: &'static str,
    selections: Vec<u8>,
}

impl Membership {
    async fn from_member(member: &Member) -> laravel::Result<Self> {
        Ok(Self {
            role: member.role,
            role_label: match member.role {
                Role::Student => "Estudante",
                Role::Instructor => "Instrutor",
                Role::Attendee => "Participante",
            },
            selections: products::queries::selections(member).await?,
        })
    }
}

impl ProgramPage {
    pub async fn resolve(visit: &Visit, notice: Option<&str>) -> laravel::Result<Self> {
        Ok(Self {
            product: visit.product.id,
            member: match &visit.member {
                Some(member) => Some(Membership::from_member(member).await?),
                None => None,
            },
            notice: notice.map(explain),
            demonstration: products::demonstration(),
        })
    }
}

fn explain(notice: &str) -> &'static str {
    match notice {
        "access_denied" => "Autorização recusada. Para entrar, permita o acesso no He4rt ID.",
        "login_required" => "Sua sessão do He4rt ID terminou. Entre novamente para continuar.",
        "consent_required" => "O He4rt ID precisa da sua autorização. Entre novamente para confirmar.",
        "unavailable" => "Não foi possível validar sua identidade. Tente entrar novamente.",
        "mismatch" => "Você usou outra conta no He4rt ID. Saia deste produto antes de trocar de conta.",
        "restricted" => "Este conteúdo é exclusivo de instrutores da Academy.",
        _ => "O pedido de entrada expirou ou pertence a outro navegador. Comece a entrada novamente.",
    }
}

use laravel::validation::invalid;
use serde::Serialize;
use url::Url;

#[derive(Default)]
pub struct ClientProfile {
    pub description: Option<String>,
    pub repository_url: Option<String>,
    pub landing_url: Option<String>,
    pub published: bool,
}

impl ClientProfile {
    pub(crate) fn validate(&self) -> laravel::Result<()> {
        if self.description.as_ref().is_some_and(|text| text.chars().count() > 500) {
            invalid!(description => "Use até 500 caracteres.");
        }
        if self.repository_url.as_deref().is_some_and(|link| !public_link(link)) {
            invalid!(repository_url => "Informe o link HTTPS do repositório público, sem credenciais.");
        }
        if self.landing_url.as_deref().is_some_and(|link| !public_link(link)) {
            invalid!(landing_url => "Informe o link HTTPS da página do projeto, sem credenciais.");
        }
        if self.published && self.description.is_none() && self.repository_url.is_none() && self.landing_url.is_none() {
            invalid!(description => "Para publicar, adicione uma descrição ou um link.");
        }
        Ok(())
    }
}

fn public_link(link: &str) -> bool {
    link.len() <= 2048
        && link.starts_with("https://")
        && !link.contains(['\\', ' '])
        && !link.chars().any(char::is_control)
        && Url::parse(link).is_ok_and(|url| url.has_host() && url.username().is_empty() && url.password().is_none())
}

pub struct NewClient {
    pub name: String,
    pub project: Option<String>,
    pub callback: String,
    pub environment: String,
    pub profile: ClientProfile,
}

#[derive(Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Credentials {
    pub client_id: String,
    pub secret: String,
}

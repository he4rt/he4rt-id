use accounts::UserPolicy;
use laravel::http::UploadedFile;
use laravel::mail::Attachment;
use notifications::mail::{Direction, Status, TestMessage};
use serde::Serialize;

#[laravel::query]
#[derive(Serialize)]
pub struct ListMessages {
    #[default]
    #[validate(max_length(255))]
    pub search: String,
    pub direction: Option<Direction>,
    pub state: Option<Status>,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct CreateTestMessage {
    #[validate(bail, required.message("Informe o destinatário."), email.message("Informe um e-mail válido."), max_length(255))]
    recipient: String,
    #[validate(bail, required.message("Informe o assunto."), max_length(200))]
    subject: String,
    #[validate(bail, required.message("Escreva uma mensagem."), max_length(10000))]
    body: String,
    #[validate(mimes("pdf", "png", "jpg", "jpeg").message("Use um arquivo PDF, PNG ou JPEG."), extensions("pdf", "png", "jpg", "jpeg").message("Use a extensão PDF, PNG ou JPEG."), max_kilobytes(2048).message("Use um arquivo de até 2 MB."))]
    attachment: Option<UploadedFile>,
}

impl CreateTestMessage {
    pub async fn into_message(self) -> laravel::Result<TestMessage> {
        let attachment = match self.attachment {
            Some(file) => Some(Attachment::from_upload(&file).await?),
            None => None,
        };
        Ok(TestMessage {
            recipient: self.recipient,
            subject: self.subject,
            body: self.body,
            attachment,
        })
    }
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct CreateRedelivery {
    #[validate(bail, required.message("Confirme o destinatário."), email.message("Informe um e-mail válido."), max_length(255))]
    pub recipient: String,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct RequestSynchronization {}

#[laravel::query]
pub struct ListTemplates {
    pub template: Option<String>,
}

#[laravel::query]
pub struct ListRecipients {
    #[default]
    #[validate(min_length(2), max_length(255))]
    pub search: String,
}

#[laravel::input]
#[validate(authorize(UserPolicy::access_admin))]
pub struct CreateTemplateTest {
    #[validate(bail, required.message("Escolha um modelo."), max_length(512))]
    pub template: String,
    #[validate(bail, required.message("Informe o destinatário."), email.message("Selecione um usuário ou informe um e-mail válido."), max_length(255))]
    pub recipient: String,
}

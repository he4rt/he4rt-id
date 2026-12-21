use laravel::mail::{self, Message};
use laravel::validation::invalid;

use crate::mail::templates::Catalog;

pub async fn send_template_test(catalog: &Catalog, name: &str, recipient: &str) -> laravel::Result<()> {
    let Some(template) = catalog.discover()?.into_iter().find(|item| item.name == name) else {
        invalid!(template => "Modelo indisponível. Atualize a lista e escolha outro modelo.");
    };
    let Ok(preview) = template.render() else {
        invalid!(template => "Não foi possível gerar a prévia. Confira o modelo e os dados de exemplo.");
    };

    // Only copy the rendered bodies. A test must never inherit the original recipients.
    let mut message = Message::new()
        .subject(format!("[Teste] {}", preview.subject()))
        .tag("better_mail", "test");
    if let Some(html) = preview.html() {
        message = message.html(html);
    }
    if let Some(text) = preview.text() {
        message = message.text(text);
    }
    mail::to(recipient).queue(message).await?;
    Ok(())
}

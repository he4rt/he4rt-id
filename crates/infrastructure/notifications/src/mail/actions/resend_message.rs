use laravel::mail::{self, Attachment, Message};
use laravel::validation::invalid;

use crate::mail::{MailMessage, queries};

pub async fn resend_message(message: &MailMessage, recipient: &str) -> laravel::Result<()> {
    let Some(content) = queries::content(message)
        .await?
        .filter(|content| content.can_resend(message))
    else {
        invalid!(recipient => "Esta mensagem não está disponível para reenvio.");
    };
    // A new delivery uses the configured sender and only the explicitly confirmed recipient.
    let mut copy = Message::new()
        .subject(content.envelope.subject)
        .tag("better_mail_parent", message.id.to_string());
    if let Some(html) = content.html {
        copy = copy.html(html);
    }
    if let Some(text) = content.text {
        copy = copy.text(text);
    }
    for file in content.attachments {
        let url = queries::provider(message)
            .await?
            .attachment_url(message.direction, &message.external_id, &file.id)
            .await?;
        copy = copy.attach(
            Attachment::from_url(url)
                .name(file.filename)
                .content_type(file.content_type),
        );
    }
    mail::to(recipient).queue(copy).await?;
    Ok(())
}

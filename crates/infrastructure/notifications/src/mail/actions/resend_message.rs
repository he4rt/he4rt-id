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
    let stored = queries::attachments(message).await?;
    for file in content.attachments {
        let Some(location) = stored.get(&file.id) else {
            invalid!(recipient => "Sincronize os anexos antes de reenviar.");
        };
        let attachment = Attachment::from_storage_disk(&location.disk, &location.object_key)
            .name(file.safe_name())
            .content_type(file.content_type);
        copy = match file.content_id {
            Some(cid) => copy.embed(cid, attachment),
            None => copy.attach(attachment),
        };
    }
    mail::to(recipient).queue(copy).await?;
    Ok(())
}

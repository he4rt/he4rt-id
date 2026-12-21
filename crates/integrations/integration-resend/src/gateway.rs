use async_trait::async_trait;
use notifications::mail::{Attachment, Content, Direction, Envelope, contracts::MailProvider};

use crate::{
    Resend,
    client::{path, valid_id},
    data::{Download, Email},
};

#[async_trait]
impl MailProvider for Resend {
    fn name(&self) -> &'static str {
        "resend"
    }

    fn is_configured(&self) -> bool {
        self.has_key()
    }

    async fn fetch(&self, direction: Direction, external_id: &str) -> laravel::Result<Content> {
        let path = path(direction, external_id)?;
        let email: Email = self.get(&path).await?;
        if email.id != external_id {
            return Err(laravel::Error::msg("Resend returned a different message"));
        }
        let files = match email.attachments {
            Some(files) => files,
            None => self.attachments(&path).await?,
        };
        Ok(Content {
            envelope: Envelope {
                from: email.from,
                to: email.to.unwrap_or_default(),
                subject: email.subject.unwrap_or_default(),
                cc: email.cc.unwrap_or_default(),
                bcc: email.bcc.unwrap_or_default(),
                reply_to: email.reply_to.unwrap_or_default(),
            },
            text: email.text,
            html: email.html,
            attachments: files
                .into_iter()
                .map(|file| Attachment {
                    id: file.id,
                    filename: file.filename.unwrap_or_else(|| "Anexo".into()),
                    content_type: file.content_type.unwrap_or_else(|| "application/octet-stream".into()),
                    size: file.size,
                    content_id: file.content_id,
                })
                .collect(),
            message_id: email.message_id,
            authentication: email.authentication.unwrap_or_default().into_iter().collect(),
            headers: email.headers.unwrap_or_default().into_iter().collect(),
            tags: email
                .tags
                .unwrap_or_default()
                .into_iter()
                .map(|tag| (tag.name, tag.value))
                .collect(),
        })
    }

    async fn download(
        &self,
        direction: Direction,
        external_id: &str,
        attachment: &Attachment,
    ) -> laravel::Result<Vec<u8>> {
        let path = path(direction, external_id)?;
        // Pre-send copies have a local position until Resend assigns its own IDs.
        let id = if direction == Direction::Outbound && attachment.id.starts_with("local-") {
            let files = self.attachments(&path).await?;
            let mut matching = files.into_iter().filter(|file| {
                file.filename.as_deref() == Some(attachment.filename.as_str())
                    && file.size == attachment.size
                    && file.content_id == attachment.content_id
            });
            let file = matching
                .next()
                .filter(|_| matching.next().is_none())
                .ok_or_else(|| laravel::Error::msg("cannot uniquely identify archived attachment"))?;
            file.id
        } else {
            attachment.id.clone()
        };
        if !valid_id(&id) {
            return Err(laravel::Error::msg("invalid attachment identifier"));
        }
        let download: Download = self.get(&format!("{path}/attachments/{id}")).await?;
        if download.id != id {
            return Err(laravel::Error::msg("Resend returned a different attachment"));
        }
        crate::client::download(&download.download_url, attachment.size).await
    }
}

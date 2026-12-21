use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct MailAttachment {
    pub id: u64,
    pub message_id: Option<u64>,
    pub attachment_id: String,
    pub disk: String,
    pub object_key: String,
    pub stored_at: Option<Timestamp>,
}

impl MailAttachment {
    pub async fn available(&self) -> laravel::Result<bool> {
        if self.stored_at.is_none() {
            return Ok(false);
        }
        laravel::storage::disk(&self.disk)?.exists(&self.object_key).await
    }
}

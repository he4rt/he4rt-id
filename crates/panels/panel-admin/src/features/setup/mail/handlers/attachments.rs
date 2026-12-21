use accounts::{User, UserPolicy};
use laravel::prelude::*;
use laravel::storage::{self, FileResponse};
use notifications::mail::{MailMessage, queries};

#[derive(serde::Deserialize)]
pub struct FileParams {
    file: String,
}

pub async fn show(
    Authenticated(actor): Authenticated<User>,
    message: MailMessage,
    Params(params): Params<FileParams>,
) -> laravel::Result<FileResponse> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let (file, stored) = queries::attachment(&message, &params.file).await?.or_abort(404)?;
    Ok(storage::disk(&stored.disk)?
        .download(&stored.object_key)?
        .name(file.safe_name())
        .content_type("application/octet-stream"))
}

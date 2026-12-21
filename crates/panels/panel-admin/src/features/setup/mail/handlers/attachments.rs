use accounts::{User, UserPolicy};
use laravel::prelude::*;
use notifications::mail::{MailMessage, queries};

#[derive(serde::Deserialize)]
pub struct FileParams {
    file: String,
}

pub async fn show(
    Authenticated(actor): Authenticated<User>,
    message: MailMessage,
    Params(params): Params<FileParams>,
) -> laravel::Result<Redirect> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    let url = queries::attachment_url(&message, &params.file).await?.or_abort(404)?;
    Ok(Redirect::to(url))
}

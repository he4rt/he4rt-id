use laravel::inertia::{self, Page, props};

use crate::shared::data::RegistrationFlags;

pub async fn show() -> laravel::Result<Page> {
    let flags = RegistrationFlags::resolve().await?;
    Ok(inertia::render("landing/index", props! { flags }))
}

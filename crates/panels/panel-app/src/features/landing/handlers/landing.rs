use laravel::head;
use laravel::inertia::{self, Page, props};

use crate::shared::data::RegistrationFlags;
use crate::shared::head::public;

pub async fn show() -> laravel::Result<Page> {
    let flags = RegistrationFlags::resolve().await?;
    if accounts::identity::enabled() {
        head::merge(public(
            "Coloque o login da He4rt no seu projeto e chame a comunidade para testar.",
        ));
        let issuer = identity::issuer::origin();
        return Ok(inertia::render("landing/identity", props! { flags, issuer }));
    }
    Ok(inertia::render("landing/index", props! { flags }))
}

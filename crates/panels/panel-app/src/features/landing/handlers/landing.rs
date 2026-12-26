use laravel::head;
use laravel::inertia::{self, Page, props};

use crate::shared::data::{Product, RegistrationFlags};
use crate::shared::head::public;

pub async fn show() -> laravel::Result<Page> {
    let flags = RegistrationFlags::resolve().await?;
    if accounts::identity::enabled() {
        head::merge(public(
            "Uma conta para estudar na Academy, participar da Conf e criar aplicações na comunidade He4rt.",
        ));
        return Ok(inertia::render(
            "landing/identity",
            props! { flags, products => Product::all() },
        ));
    }
    Ok(inertia::render("landing/index", props! { flags }))
}

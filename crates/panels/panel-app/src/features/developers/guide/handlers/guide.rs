use laravel::head;
use laravel::inertia::{self, Page, props};

use crate::shared::head::public;

pub async fn show() -> Page {
    head::merge(
        public("Coloque o login da He4rt no seu app com OpenID Connect. Veja o emissor e os passos da integração.")
            .title("He4rt Developers"),
    );
    inertia::render("guide/index", props! { issuer => identity::issuer::origin() })
}

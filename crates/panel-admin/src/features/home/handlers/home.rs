use app::domains::accounts::User;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

pub async fn show() -> laravel::Result<Page> {
    head::merge(Head::new().title("Administração"));
    let accounts = User::query().count().await?;
    Ok(inertia::render("home/index", props! { accounts }).without_ssr())
}

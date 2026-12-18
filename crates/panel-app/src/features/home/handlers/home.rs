use app::domains::accounts::User;
use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use crate::shared::data::Account;

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    head::merge(Head::new().title("Visão geral"));
    let account = Account::from_user(user).await?;
    Ok(inertia::render("home/index", props! { account }))
}

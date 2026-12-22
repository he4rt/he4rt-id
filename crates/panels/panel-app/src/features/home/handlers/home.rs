use accounts::User;
use laravel::auth::Authenticated;
use laravel::feature::HasFeatures;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};

use super::super::data::DashboardFlags;
use crate::flags;
use crate::shared::data::Account;

#[laravel::auth::page(home)]
pub async fn show(
    Authenticated(user): Authenticated<User>,
    session: laravel::session::Session,
) -> laravel::Result<Page> {
    if accounts::identity::enabled() {
        return crate::features::account::connections::index(user, session).await;
    }
    head::merge(Head::new().title("Visão geral"));
    let flags = DashboardFlags {
        compact_dashboard: user.features().active(flags::compact_dashboard).await?,
    };
    let account = Account::from_user(user, &session).await?;
    Ok(inertia::render("home/index", props! { account, flags }))
}

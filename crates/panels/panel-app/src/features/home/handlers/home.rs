use accounts::User;
use laravel::feature::HasFeatures;
use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::prelude::*;

use super::super::data::DashboardFlags;
use crate::flags;
use crate::shared::data::Account;

const INTENDED: &str = "url.intended";

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Response> {
    if accounts::identity::enabled() {
        // Every ID sign-in ends here, after the second factor. Resume the page the guest first asked for.
        if session.has(INTENDED) {
            return Ok(Redirect::intended(show, ()).into_response());
        }
        let page = crate::features::account::connections::index(user, session).await?;
        return Ok(page.into_response());
    }
    head::merge(Head::new().title("Visão geral"));
    let flags = DashboardFlags {
        compact_dashboard: user.features().active(flags::compact_dashboard).await?,
    };
    let account = Account::from_user(user, &session).await?;
    Ok(inertia::render("home/index", props! { account, flags }).into_response())
}

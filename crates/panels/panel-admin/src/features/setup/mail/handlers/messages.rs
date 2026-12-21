use accounts::{User, UserPolicy};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use notifications::mail::MailMessage;

use super::super::{queries, requests::ListMessages};

pub async fn index(
    Authenticated(actor): Authenticated<User>,
    Query(filters): Query<ListMessages>,
) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    head::merge(Head::new().title("E-mails"));
    Ok(inertia::render("mail/index", queries::directory(filters).await?).without_ssr())
}

pub async fn show(Authenticated(actor): Authenticated<User>, message: MailMessage) -> laravel::Result<Page> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    head::merge(Head::new().title("Detalhes do e-mail"));
    Ok(inertia::render("mail/show", queries::details(message).await?).without_ssr())
}

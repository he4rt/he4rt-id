use accounts::{User, actions};
use laravel::auth::PersonalAccessToken;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use super::super::{
    data::{IssuedToken, TokenRow},
    requests::{CreateToken, DeleteToken},
};
use crate::shared::data::Account;

pub async fn index(Authenticated(user): Authenticated<User>, session: Session) -> laravel::Result<Page> {
    head::merge(Head::new().title("Tokens pessoais"));
    let tokens: Vec<TokenRow> = PersonalAccessToken::of(&user)
        .await?
        .into_iter()
        .map(Into::into)
        .collect();
    let account = Account::from_user(user, &session).await?;
    let page = inertia::render("profile/tokens", props! {account, tokens}).without_ssr();
    Ok(match session.pull::<IssuedToken>("issued_token") {
        Some(value) => page.flash("personalToken", value),
        None => page,
    })
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<CreateToken>,
) -> laravel::Result<Redirect> {
    let token = actions::issue_token(&user, input.name).await?.or_abort(403)?;
    let issued = IssuedToken {
        id: token.token().id,
        value: token.plain_text().to_owned(),
    };
    Ok(redirect!(index).with("issued_token", issued))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params(id): Params<i64>,
    Valid(_): Valid<DeleteToken>,
) -> laravel::Result<Redirect> {
    PersonalAccessToken::find(&user, id)
        .await?
        .or_abort(404)?
        .revoke()
        .await?;
    Ok(redirect!(index).with("status", "Token revogado."))
}

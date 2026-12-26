use super::super::cookie_name;
use crate::features::account::{auth as login, two_factor};
use accounts::{User, identity as session_state};
use identity::authorization::{self, Invalid};
use laravel::{
    auth::Auth,
    cookie::{Cookie, SameSite},
    prelude::*,
};
use std::collections::BTreeMap;

pub async fn create(auth: Auth<User>, session: Session, request: Request) -> laravel::Result<Response> {
    begin(auth, session, request.uri().query().unwrap_or_default().as_bytes()).await
}

pub async fn store(auth: Auth<User>, session: Session, request: Request) -> laravel::Result<Response> {
    laravel::abort_unless(
        request.header("content-type").and_then(|v| v.split(';').next()) == Some("application/x-www-form-urlencoded"),
        400,
    )?;
    begin(auth, session, request.content().or_abort(400)?).await
}

async fn begin(auth: Auth<User>, session: Session, raw: &[u8]) -> laravel::Result<Response> {
    laravel::abort_unless(raw.len() <= 16384, 400)?;
    let mut fields = BTreeMap::new();
    for (key, value) in url::form_urlencoded::parse(raw) {
        laravel::abort_unless(fields.insert(key.into_owned(), value.into_owned()).is_none(), 400)?;
    }
    let app = authorization::application(fields.get("client_id").or_abort(400)?)
        .await?
        .or_abort(400)?;
    let body = match authorization::parse(fields, &app) {
        Ok(body) => body,
        Err(Invalid::Unsafe) => laravel::abort!(400),
        Err(Invalid::Redirect(url)) => return Ok(super::decisions::redirect(url)),
    };
    let user = auth.user().await?;
    let time = user.as_ref().and_then(|u| session_state::auth_time(u, &session));
    let reauth = time.is_some_and(|t| body.reauthenticate(t));
    if body.prompt.as_deref() == Some("none") && (time.is_none() || reauth) {
        return Ok(super::decisions::redirect(body.error("login_required")));
    }
    let (attempt, binding) = body.start(user.as_ref().map(|u| u.id), reauth).await?;
    let response = if let Some(user) = &user
        && time.is_some()
    {
        super::decisions::resolve(&attempt, user, &session, &auth, None).await?
    } else {
        let destination = if user.is_some() {
            redirect!(two_factor::show)
        } else {
            redirect!(login::login)
        };
        destination.with_query([("tx", &attempt.flow)]).into_response()
    };
    if response.status().is_redirection() && time.is_some() {
        return Ok(response);
    }
    Ok(response.with_cookie(
        Cookie::new(cookie_name(&attempt.flow), binding)
            .secure(true)
            .path("/")
            .same_site(SameSite::Lax)
            .http_only(true)
            .max_age(authorization::ATTEMPT_SECONDS.seconds()),
    ))
}

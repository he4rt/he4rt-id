use laravel::prelude::*;
use laravel::validation::ValidRequest;

use super::super::attempt::{Attempt, pending};
use super::super::requests::{BeginSession, EndSession};
use crate::shared::product::{Visit, cookie, session_cookie};

pub async fn create(Query(options): Query<BeginSession>, request: Request) -> laravel::Result<Response> {
    let visit = Visit::resolve(&request).await?;
    let (location, attempt) = Attempt::begin(&visit, &options)?;
    Ok(Redirect::to(&location).with_cookie(attempt).into_response())
}

pub async fn destroy(form: ValidRequest<EndSession>) -> laravel::Result<Response> {
    let visit = Visit::resolve(form.request()).await?;
    if let Some(key) = &visit.key {
        identity::products::close_session(key).await?;
    }
    let mut response = visit
        .redirect()
        .with_cookie(cookie(session_cookie(visit.product.id), String::new(), 0));
    for name in pending(form.request(), visit.product.id) {
        response = response.with_cookie(cookie(name, String::new(), 0));
    }
    Ok(response.into_response())
}

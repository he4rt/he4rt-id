use laravel::prelude::*;

use super::super::attempt::{Attempt, cookie_name};
use super::super::requests::FinishSession;
use crate::shared::product::{Visit, cookie, session_cookie};

pub async fn show(Query(input): Query<FinishSession>, request: Request) -> laravel::Result<Response> {
    let visit = Visit::resolve(&request).await?;
    let product = visit.product.id;
    let Some(attempt) = Attempt::resume(&request, product, &input) else {
        return Ok(visit.refuse("invalid").into_response());
    };
    let spent = cookie(
        cookie_name(product, input.state.as_deref().unwrap_or_default()),
        String::new(),
        0,
    );
    if let Some(reason) = &input.error {
        return Ok(visit.refuse(reason).with_cookie(spent).into_response());
    }
    let code = input.code.as_deref().unwrap_or_default();
    let proof = identity::products::redeem(&visit.product, code, &attempt.verifier).await?;
    let Some(proof) = proof.filter(|proof| attempt.accepts(proof)) else {
        return Ok(visit.refuse("unavailable").with_cookie(spent).into_response());
    };
    if visit
        .member
        .as_ref()
        .is_some_and(|member| member.subject != proof.subject)
    {
        return Ok(visit.refuse("mismatch").with_cookie(spent).into_response());
    }
    let key = identity::products::open_session(&proof, visit.key.as_deref()).await?;
    let session = cookie(session_cookie(product), key, identity::products::SESSION_SECONDS);
    Ok(visit.redirect().with_cookie(spent).with_cookie(session).into_response())
}

mod data;
pub mod handlers;
mod requests;

use crate::features::{account::two_factor, home};
use accounts::{User, identity as session_state};
use identity::{Attempt, authorization};
use laravel::{
    auth::Auth,
    http::{Next, middleware},
    inertia,
    prelude::*,
};

fn cookie_name(flow: &str) -> String {
    format!("__Host-flow-{flow}")
}

async fn load(req: &Request, flow: &str) -> laravel::Result<Attempt> {
    let binding = req.cookie(&cookie_name(flow)).or_abort(400)?;
    authorization::resume(flow, &binding).await?.or_abort(400)
}

/// Whether this browser can still continue the sign-in.
pub async fn is_pending(request: &Request, flow: &str) -> laravel::Result<bool> {
    let Some(binding) = request.cookie(&cookie_name(flow)) else {
        return Ok(false);
    };
    Ok(authorization::resume(flow, &binding).await?.is_some())
}

#[middleware]
pub async fn continue_attempt(
    auth: Auth<User>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    if !session_state::enabled() {
        return Ok(next.run(request).await);
    }
    let user = auth.user().await?;
    let verified = user.as_ref().is_some_and(|u| session_state::verified(u, &session));
    if let Some(user) = &user
        && !session_state::current(user, &session)
    {
        auth.logout().await?;
        return Ok(redirect!(crate::features::account::auth::login).into_response());
    }
    let guest = matches!(request.path(), "/login" | "/register");
    let challenge = request.path() == "/app/two-factor";
    let dashboard = request.path() == "/app";
    let get = request.method() == "GET";
    if get && request.path() == "/" && user.is_some() {
        return Ok(if verified {
            redirect!(home::show)
        } else {
            redirect!(two_factor::show)
        }
        .into_response());
    }
    if !guest && !challenge && !dashboard && !request.path().starts_with("/app/two-factor/") {
        return Ok(next.run(request).await);
    }
    let query = request.query::<requests::Flow>().await?;
    let Some(flow) = query.tx else {
        return Ok(next.run(request).await);
    };
    let item = load(&request, &flow).await?;
    if let Some(user) = &user {
        laravel::abort_unless(item.bind(user.id).await?, 400)?;
        if get && verified && dashboard {
            if request.header("x-inertia").is_some() {
                return Ok(inertia::location(request.full_url())?.into_response());
            }
            return handlers::decisions::resolve(&item, user, &session, &auth, None).await;
        }
        if get && (guest || (verified && challenge) || (!verified && dashboard)) {
            let to = if verified {
                redirect!(home::show)
            } else {
                redirect!(two_factor::show)
            };
            return Ok(to.with_query([("tx", flow)]).into_response());
        }
    }
    let response = next.run(request).await;
    if guest
        && !get
        && let Some(user) = auth.user().await?
    {
        laravel::abort_unless(item.bind(user.id).await?, 400)?;
    }
    Ok(response)
}

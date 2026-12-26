use super::super::{
    data::AgentConfirmation,
    requests::{AuthorizeAgent, RevokeAgent},
};
use accounts::User;
use identity::ClientPolicy;
use identity_mcp::oauth;
use laravel::{inertia, prelude::*};

const PENDING: &str = "mcp_consent";

pub async fn create(
    Authenticated(user): Authenticated<User>,
    session: Session,
    request: Request,
) -> laravel::Result<Response> {
    user.authorize(ClientPolicy::connections, ()).await?;
    let fields = oauth::fields(request.uri().query().unwrap_or_default().as_bytes()).or_abort(400)?;
    let consent = oauth::consent(&user, &fields).or_abort(400)?;
    session.put(PENDING, &consent);
    Ok(inertia::render(
        "consent/agent",
        AgentConfirmation {
            flow: &consent.flow,
            agent: &consent.agent,
            destination: &consent.redirect_uri,
            email: &user.email,
        },
    )
    .without_ssr()
    .into_response())
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<AuthorizeAgent>,
) -> laravel::Result<Response> {
    let consent = session.pull::<oauth::Consent>(PENDING).or_abort(400)?;
    let url = consent
        .decide(
            &user,
            &input.flow,
            input.choice == "allow",
            input.edit_apps.unwrap_or_default(),
            input.revoke_connections.unwrap_or_default(),
        )
        .await?
        .or_abort(400)?;
    Ok(inertia::location(url)?.into_response())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params(id): Params<u64>,
    Valid(_): Valid<RevokeAgent>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(identity_mcp::revoke(&user, id).await?, 404)?;
    Ok(redirect!(crate::features::home::show).with("status", "Agente desconectado."))
}

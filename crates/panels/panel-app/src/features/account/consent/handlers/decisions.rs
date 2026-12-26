use super::super::{
    cookie_name,
    data::{Confirmation, Shared},
    load,
    requests::Decide,
};
use accounts::User;
use identity::{Attempt, authorization::Outcome};
use laravel::{auth::Auth, inertia, prelude::*, validation::ValidRequest};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    auth: Auth<User>,
    form: ValidRequest<Decide>,
) -> laravel::Result<Response> {
    let attempt = load(form.request(), &form.tx).await?;
    resolve(&attempt, &user, &session, &auth, Some(&form.choice)).await
}

pub(super) fn redirect(url: String) -> Response {
    StatusCode::SEE_OTHER.with_header("location", url)
}

pub(crate) async fn resolve(
    attempt: &Attempt,
    user: &User,
    session: &Session,
    auth: &Auth<User>,
    choice: Option<&str>,
) -> laravel::Result<Response> {
    user.authorize(identity::ClientPolicy::connections, ()).await?;
    let time = accounts::identity::auth_time(user, session).or_abort(403)?;
    match attempt.decide(user, time, choice).await? {
        Outcome::Confirm {
            application,
            scopes,
            email_withheld,
            reauth,
        } => {
            let destination = url::Url::parse(&application.callback)?
                [url::Position::BeforeHost..url::Position::AfterPort]
                .to_string();
            Ok(inertia::render(
                "consent/show",
                Confirmation {
                    tx: &attempt.flow,
                    application: application.name,
                    destination,
                    email: &user.email,
                    reauth,
                    sandbox: application.sandbox,
                    shared: Shared {
                        name: scopes.profile.then_some(&user.name),
                        email: scopes.email.then_some(&user.email),
                    },
                    email_withheld,
                },
            )
            .without_ssr()
            .into_response())
        }
        Outcome::VerifyEmail { application } => {
            Ok(super::addresses::page(attempt, application.name, user).into_response())
        }
        Outcome::Login => {
            auth.logout().await?;
            inertia::clear_history()?;
            Ok(redirect!(crate::features::account::auth::login)
                .with_query([("tx", &attempt.flow)])
                .into_response())
        }
        Outcome::Redirect(target) => {
            let response = if choice.is_some() {
                inertia::location(target)?.into_response()
            } else {
                redirect(target)
            };
            Ok(response.without_cookie(cookie_name(&attempt.flow)))
        }
    }
}

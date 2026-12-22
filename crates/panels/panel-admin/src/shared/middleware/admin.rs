use accounts::{User, UserPolicy};
use laravel::http::{Next, middleware};
use laravel::prelude::*;

#[middleware]
pub async fn require_admin(
    user: Authenticated<User>,
    session: Session,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    if accounts::identity::enabled() {
        if !accounts::identity::verified(&user, &session) {
            return Ok(laravel::inertia::location("/app")?.into_response());
        }
        return Ok(next.run(request).await);
    }
    if accounts::flags::verification_required(user.id, session.get(accounts::flags::VERIFIED_USER)).await? {
        return Ok(laravel::inertia::location("/app/two-factor")?.into_response());
    }
    Ok(next.run(request).await)
}

use app::domains::accounts::{User, UserPolicy};
use laravel::http::{Next, middleware};
use laravel::prelude::*;

#[middleware]
pub async fn require_admin(user: Authenticated<User>, request: Request, next: Next) -> laravel::Result<Response> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    Ok(next.run(request).await)
}

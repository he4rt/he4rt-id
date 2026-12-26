use laravel::http::{Next, Request, Response, middleware};

pub mod api;
pub mod mcp;
pub mod oidc;
pub mod two_factor;
pub mod verification;
pub mod webhooks;

#[middleware]
async fn identity_only(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(accounts::identity::enabled(), 404)?;
    Ok(next.run(request).await)
}

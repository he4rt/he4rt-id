use crate::{Client, Decision};
use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;

pub async fn review_client(actor: &User, client: &Client, decision: Decision) -> laravel::Result<bool> {
    actor.authorize(UserPolicy::access_admin, ()).await?;
    transition(&client.client_id, decision).await
}

pub async fn approve_locally(client_id: &str) -> laravel::Result<bool> {
    use laravel::config::app::Environment;
    if !matches!(laravel::config().app.env, Environment::Local | Environment::Testing) || !accounts::identity::enabled()
    {
        return Ok(false);
    }
    transition(client_id, Decision::Approve).await
}

async fn transition(client_id: &str, decision: Decision) -> laravel::Result<bool> {
    let (before, after) = match decision {
        Decision::Approve => ("pending", "active"),
        Decision::Reject => ("pending", "rejected"),
        Decision::Disable => ("active", "disabled"),
    };
    let changed = Client::query()
        .filter(Client::client_id.eq(client_id) & Client::status.eq(before))
        .update()
        .status(after)
        .cleanup(decision != Decision::Approve)
        .await?;
    Ok(changed == 1)
}

use super::super::requests::RotateSecret;
use super::applications::show;
use accounts::User;
use identity::{Client, actions};
use laravel::prelude::*;

pub async fn store(
    Authenticated(actor): Authenticated<User>,
    client: Client,
    Valid(_): Valid<RotateSecret>,
) -> laravel::Result<Redirect> {
    let credentials = actions::rotate_secret(&actor, &client).await?;
    Ok(redirect!(show, &client).with("issued_client", credentials))
}

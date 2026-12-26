use accounts::User;
use laravel::auth::Auth;
use laravel::prelude::*;

use super::super::{ceremony, requests::CreatePasskeySession};
use crate::shared::two_factor::complete;

pub async fn store(
    auth: Auth<User>,
    session: Session,
    Valid(input): Valid<CreatePasskeySession>,
) -> laravel::Result<Response> {
    let user = ceremony::authenticate(&session, input.credential).await?;
    auth.login(&user).await?;
    complete(&user, &session, input.remember, false).await
}

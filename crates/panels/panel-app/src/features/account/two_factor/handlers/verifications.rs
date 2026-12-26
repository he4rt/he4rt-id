use accounts::User;
use laravel::prelude::*;

use super::super::{ceremony, requests::CreateVerification};
use crate::shared::two_factor::complete;

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<CreateVerification>,
) -> laravel::Result<Response> {
    let enrolled = ceremony::verify(&user, &session, input.credential).await?;
    complete(&user, &session, input.remember, enrolled).await
}

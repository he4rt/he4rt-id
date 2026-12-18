use laravel::prelude::*;

use super::super::{ceremony, requests::CreateLoginChallenge};

pub async fn store(session: Session, Valid(input): Valid<CreateLoginChallenge>) -> laravel::Result<Response> {
    ceremony::login_options(input.email, &session).await
}

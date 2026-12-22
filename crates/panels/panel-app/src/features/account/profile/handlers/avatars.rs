use accounts::User;
use laravel::model::update;
use laravel::prelude::*;

use super::super::requests::UpdateAvatar;
use super::profiles;

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<UpdateAvatar>,
) -> laravel::Result<Redirect> {
    let avatar = (input.avatar != "initials").then_some(input.avatar);
    update!(user { avatar }).await?;
    Ok(redirect!(profiles::edit).with("status", "Avatar atualizado."))
}

use laravel::model::update;
use laravel::time::Timestamp;

use crate::domains::accounts::User;

pub async fn update_profile(mut user: User, name: String, email: String) -> laravel::Result<User> {
    if user.email == email {
        update!(user { name }).await?;
    } else {
        update!(user {
            name,
            email,
            email_verified_at: None::<Timestamp>
        })
        .await?;
    }
    Ok(user)
}

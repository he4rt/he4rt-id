use identity::KeyStatus;
use laravel::config::app::Environment;

use super::rotate_signing_key::rotate;

pub async fn rotate_locally() -> laravel::Result<Option<KeyStatus>> {
    if !accounts::identity::enabled() || !matches!(laravel::config().app.env, Environment::Local | Environment::Testing)
    {
        return Ok(None);
    }
    let Some(current) = identity::queries::key_status().await? else {
        return Ok(None);
    };
    rotate(None, &current.kid).await
}

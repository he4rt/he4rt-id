use accounts::User;

pub async fn revoke_access(user: &User, client_id: &str) -> laravel::Result<bool> {
    let directory = crate::queries::connections(user).await?;
    if !directory.grants.iter().any(|id| id == client_id) {
        return Ok(false);
    }
    integration_he4rt::revoke(user.id, client_id).await?;
    super::record_activity(user.id, client_id, "Acesso retirado").await?;
    Ok(true)
}

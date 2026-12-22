use crate::Client;

pub async fn flush_revocations() -> laravel::Result<()> {
    for client in Client::query().filter(Client::cleanup.eq(true)).get().await? {
        integration_he4rt::disable(&client.client_id).await?;
        Client::query()
            .filter(Client::id.eq(client.id))
            .update()
            .cleanup(false)
            .await?;
    }
    Ok(())
}

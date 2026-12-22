use crate::Client;

pub async fn flush_revocations() -> laravel::Result<()> {
    let mut failures = None;
    for client in Client::query().filter(Client::cleanup.eq(true)).get().await? {
        crate::authorization::discard(&client.client_id).await?;
        if let Err(error) = integration_he4rt::disable(&client.client_id).await {
            failures = Some(error);
            continue;
        }
        Client::query()
            .filter(Client::id.eq(client.id))
            .update()
            .cleanup(false)
            .await?;
    }
    failures.map_or(Ok(()), Err)
}

use crate::Client;

// Startup only. A credential whose delivery was interrupted must not become usable.
pub async fn recover_clients() -> laravel::Result<()> {
    Client::query()
        .filter(Client::status.is_in(["creating", "rotating"]))
        .update()
        .status("disabled")
        .cleanup(true)
        .await?;
    super::flush_revocations().await
}

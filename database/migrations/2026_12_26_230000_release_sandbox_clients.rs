use laravel::db::Transaction;

/// Test applications no longer wait for a review, so they cannot reserve an address that production needs.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.query("DROP INDEX identity_clients_callback_unique")
        .statement()
        .await?;
    tx.query(
        "CREATE UNIQUE INDEX identity_clients_callback_unique ON identity_clients (callback) \
         WHERE environment = 'production'",
    )
    .statement()
    .await?;
    tx.query("UPDATE identity_clients SET status = 'active' WHERE environment = 'sandbox' AND status = 'pending'")
        .statement()
        .await?;
    Ok(())
}

use laravel::db::Transaction;

/// Every developer has the same localhost, so only a public address belongs to a single application.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("identity_clients", |table| {
            table.drop_unique(["callback"]);
        })
        .await?;
    tx.query(
        "CREATE UNIQUE INDEX identity_clients_callback_unique ON identity_clients (callback) \
         WHERE substr(callback, 1, 8) = 'https://'",
    )
    .statement()
    .await?;
    Ok(())
}

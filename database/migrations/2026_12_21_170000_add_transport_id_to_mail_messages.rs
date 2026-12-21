use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("mail_messages", |table| {
            table.string("transport_id").nullable();
            table.unique(["provider", "transport_id"]);
        })
        .await
}

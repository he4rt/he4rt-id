use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("flag_changes", |table| {
            table.id();
            // Keep both IDs after account deletion. A missing target means global.
            table.foreign_id("actor_id");
            table.foreign_id("user_id").nullable();
            table.string("name");
            table.string("operation");
            table.timestamp("created_at");
        })
        .await
}

use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("recovery_codes", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.binary("digest");
            table.timestamp("created_at");
            table.unique(["user_id", "digest"]);
        })
        .await
}

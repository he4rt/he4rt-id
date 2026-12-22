use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("identity_audits", |table| {
            table.id();
            // Preserve actor IDs even after the corresponding account is removed.
            table.foreign_id("actor_id");
            table.string("operation");
            table.string("target");
            table.timestamp("created_at");
            table.index(["actor_id", "id"]);
        })
        .await
}

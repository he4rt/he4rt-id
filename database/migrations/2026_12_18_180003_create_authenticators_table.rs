use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("authenticators", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.unique(["user_id"]);
            table.text("secret");
            table.big_integer("last_used_step");
            table.timestamp("created_at");
        })
        .await
}

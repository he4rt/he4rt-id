use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("passkeys", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.unique(["user_id"]);
            table.string("user_handle").unique();
            table.binary("credential_id").unique();
            table.text("credential");
            table.big_integer("revision").default(0);
            table.timestamp("created_at");
        })
        .await
}

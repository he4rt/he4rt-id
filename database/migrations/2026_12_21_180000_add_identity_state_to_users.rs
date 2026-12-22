use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.big_integer("suspended_at").nullable();
            table.big_integer("identity_version").default(0);
            table.string("avatar").length(32).nullable();
        })
        .await
}

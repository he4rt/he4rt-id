use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("identity_clients", |table| {
            table.text("description").nullable();
            table.text("repository_url").nullable();
            table.text("landing_url").nullable();
            table.boolean("published").default(false);
        })
        .await
}

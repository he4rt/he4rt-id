use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("identity_audits", |table| {
            table.foreign_id("actor_id").nullable().change();
        })
        .await
}

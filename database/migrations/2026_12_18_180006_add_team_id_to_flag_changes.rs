use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("flag_changes", |table| {
            // Like user_id, retain the target of historical changes after deletion.
            table.foreign_id("team_id").nullable();
        })
        .await
}

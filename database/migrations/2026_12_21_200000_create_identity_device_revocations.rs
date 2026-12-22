use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("identity_device_revocations", |table| {
            table.big_integer("account_id");
            table.string("device").length(64);
            table.big_integer("expires_at").index();
            table.unique(["account_id", "device"]);
        })
        .await
}

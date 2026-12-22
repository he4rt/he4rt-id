use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema().create("identity_attempts", |table| {
        table.id();
        table.string("flow").unique();
        table.string("binding");
        table.string("client_id");
        table.text("payload");
        table.big_integer("account").nullable();
        table.string("stage");
        table.big_integer("issued");
        table.big_integer("expires").index();
        table.index(["client_id","account"]);
    }).await?;
    tx.schema().create("identity_withdrawals", |table| {
        table.id();
        table.big_integer("account");
        table.string("client_id");
        table.unique(["account","client_id"]);
    }).await
}

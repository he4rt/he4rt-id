use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema().create("identity_clients", |table| {
        table.id();
        table.string("client_id").unique();
        table.string("owner").index();
        table.string("project").default("");
        table.string("name");
        table.text("callback").unique();
        table.string("environment").default("sandbox");
        table.string("status").index();
        table.boolean("cleanup").default(false);
        table.unique(["owner","project","environment"]);
    }).await?;
    tx.schema().create("identity_activity", |table| {
        table.id();
        table.big_integer("account");
        table.string("client_id");
        table.string("action");
        table.big_integer("occurred_at").index();
        table.index(["client_id","id"]);
        table.index(["account","id"]);
    }).await
}

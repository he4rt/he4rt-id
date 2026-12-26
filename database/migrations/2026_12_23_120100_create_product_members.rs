use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("product_members", |table| {
            table.id();
            table.string("product");
            table.string("subject").length(36);
            table.string("role");
            table.unique(["product", "subject"]);
        })
        .await?;
    tx.schema()
        .create("product_selections", |table| {
            table.id();
            table
                .foreign_id("member_id")
                .references("product_members")
                .cascade_on_delete();
            table.small_integer("entry");
            table.unique(["member_id", "entry"]);
        })
        .await
}

use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("teams", |table| {
            table.id();
            table.foreign_id("owner_id").references("users").restrict_on_delete();
            table.string("name").length(80);
            table.string("slug").length(63).unique();
            table.string("color").length(16);
            table.timestamps();
            table.index(["owner_id"]);
        })
        .await
}

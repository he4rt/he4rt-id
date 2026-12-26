use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("mcp_grants", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.big_integer("identity_version");
            table.string("agent");
            table.string("client_hash");
            table.text("redirect_uri");
            table.text("resource");
            table.boolean("edit_apps");
            table.boolean("revoke_connections");
            table.string("flow").unique();
            table.string("code_hash").unique();
            table.string("challenge");
            table.string("access_hash").nullable().unique();
            table.big_integer("access_until");
            table.big_integer("expires").index();
        })
        .await?;
    tx.schema()
        .create("mcp_refresh_tokens", |table| {
            table.id();
            table
                .foreign_id("grant_id")
                .references("mcp_grants")
                .cascade_on_delete();
            table.string("hash").unique();
            table.boolean("spent");
        })
        .await
}

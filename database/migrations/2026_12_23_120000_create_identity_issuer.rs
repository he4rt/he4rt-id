use laravel::db::{self, Transaction, col};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // The issuer now writes the client and its credential together, so no intermediate state remains.
    db::table("identity_clients")
        .filter(col("status").is_in(["creating", "rotating"]))
        .update(db::values! { status: "disabled" })
        .await?;
    tx.schema()
        .alter("identity_clients", |table| {
            table.text("secret_hash").nullable();
            table.drop_column("cleanup");
        })
        .await?;
    tx.schema()
        .create("identity_subjects", |table| {
            table.id();
            table.big_integer("account").unique();
            table.string("subject").length(36).unique();
        })
        .await?;
    tx.schema()
        .create("identity_grants", |table| {
            table.id();
            table.big_integer("account");
            table.string("client_id").index();
            table.string("generation").length(36);
            table.unique(["account", "client_id"]);
        })
        .await?;
    tx.schema()
        .create("identity_codes", |table| {
            table.id();
            table.string("hash").length(64).unique();
            table
                .foreign_id("grant_id")
                .references("identity_grants")
                .cascade_on_delete();
            table.text("payload");
            table.big_integer("identity_version");
            table.string("device").length(64).nullable();
            table.big_integer("expires").index();
        })
        .await?;
    tx.schema()
        .create("identity_tokens", |table| {
            table.id();
            table.string("jti").unique();
            table
                .foreign_id("grant_id")
                .references("identity_grants")
                .cascade_on_delete();
            table.big_integer("identity_version");
            table.big_integer("expires").index();
        })
        .await?;
    tx.schema()
        .create("identity_keys", |table| {
            table.id();
            table.string("kid").unique();
            // NULL values never collide, so the unique index allows a single active key.
            table.boolean("active").nullable().unique();
            table.text("private_key").nullable();
            table.text("jwk");
            table.big_integer("retired_until").nullable();
        })
        .await?;
    tx.schema()
        .create("identity_product_sessions", |table| {
            table.id();
            table.string("hash").length(64).unique();
            table.string("product");
            table.big_integer("account").index();
            table.big_integer("identity_version");
            table.string("device").length(64);
            table.big_integer("expires").index();
        })
        .await
}

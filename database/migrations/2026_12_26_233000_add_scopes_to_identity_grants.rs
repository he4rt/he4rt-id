use laravel::db::Transaction;

/// Earlier grants shared only the identifier, and they stay that way.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("identity_grants", |table| {
            table.string("scopes").default("openid");
        })
        .await
}

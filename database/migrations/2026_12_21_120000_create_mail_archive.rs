use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("mail_messages", |table| {
            table.id();
            table.string("provider").length(64);
            table.string("external_id");
            table.string("direction").length(16);
            table.text("sender");
            table.text("recipients");
            table.text("subject");
            table.string("status").length(32);
            table.timestamp("last_event_at");
            table.timestamp("synced_at").nullable();
            table.timestamp("created_at");
            table.unique(["provider", "external_id"]);
            table.index(["last_event_at", "id"]);
            table.index(["direction", "status"]);
        })
        .await?;
    tx.schema()
        .create("mail_events", |table| {
            table.id();
            table.foreign_id("message_id").references("mail_messages").cascade_on_delete();
            table.string("provider").length(64);
            table.string("event_id");
            table.string("kind").length(32);
            table.timestamp("occurred_at");
            table.text("payload");
            table.unique(["provider", "event_id"]);
            table.index(["message_id", "occurred_at"]);
        })
        .await?;
    tx.schema()
        .create("mail_contents", |table| {
            table.foreign_id("message_id").references("mail_messages").cascade_on_delete();
            table.unique(["message_id"]);
            table.text("content");
        })
        .await
}

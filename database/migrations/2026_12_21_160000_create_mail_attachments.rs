use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("mail_attachments", |table| {
            table.id();
            // An orphan keeps the storage location until deletion succeeds, even across restarts.
            table.foreign_id("message_id").nullable().references("mail_messages").null_on_delete();
            table.string("attachment_id");
            table.string("disk");
            table.string("object_key").unique();
            table.timestamp("stored_at").nullable();
            table.unique(["message_id", "attachment_id"]);
        })
        .await
}

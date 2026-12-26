use laravel::db;
use laravel::model::create;

use crate::{ENTRIES, Member, Selection};

pub async fn toggle_selection(member: &Member, entry: u8) -> laravel::Result<bool> {
    if !(1..=ENTRIES).contains(&entry) {
        return Ok(false);
    }
    db::transaction(async |_| {
        let removed = Selection::query()
            .filter(Selection::member_id.eq(member.id) & Selection::entry.eq(entry))
            .delete()
            .await?;
        if removed == 0 {
            create!(Selection {
                member_id: member.id,
                entry
            })
            .await?;
        }
        Ok(true)
    })
    .await
}

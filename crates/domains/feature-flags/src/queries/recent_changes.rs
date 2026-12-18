use crate::FlagChange;

pub async fn recent_changes() -> laravel::Result<Vec<FlagChange>> {
    FlagChange::query()
        .order_by(FlagChange::id.desc())
        .limit(25)
        .get()
        .await
}

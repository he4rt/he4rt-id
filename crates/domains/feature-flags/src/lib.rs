pub mod actions;
mod data;
mod models;
pub mod queries;

pub use data::{ChangeFlag, FlagTarget};
pub use models::FlagChange;

// The flag write and its audit record must commit on the same connection.
pub fn ensure_auditable_store() -> laravel::Result<()> {
    let config = laravel::config();
    let features = &config.features;
    if features.store != laravel::config::features::Store::Database
        || features
            .connection
            .as_ref()
            .is_some_and(|name| name != &config.database.default)
    {
        return Err(laravel::Error::msg(
            "Feature flag administration requires the database store on the default connection",
        ));
    }
    Ok(())
}

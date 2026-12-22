use laravel::db::{self, col};
use laravel::time::Timestamp;
use sha2::{Digest, Sha256};

use crate::User;

pub struct Device {
    pub handle: String,
    pub current: bool,
    pub last_activity: Timestamp,
    pub user_agent: String,
}

pub async fn devices(user: &User, current: &str) -> laravel::Result<Vec<Device>> {
    let rows = sessions(user)
        .select(["id", "last_activity", "user_agent"])
        .order_by(col("last_activity").desc())
        .order_by(col("id").asc())
        .get::<(String, Timestamp, Option<String>)>()
        .await?;
    Ok(rows
        .into_iter()
        .map(|(id, last_activity, user_agent)| Device {
            handle: device_handle(&id),
            current: id == current,
            last_activity,
            user_agent: user_agent.unwrap_or_default(),
        })
        .collect())
}

pub(crate) fn sessions(user: &User) -> db::Builder {
    let config = laravel::config();
    let cutoff = (laravel::now() - *config.session.lifetime).timestamp();
    db::table(config.session.table.as_str())
        .filter(col("user_id").eq(user.id) & col("last_activity").ge(cutoff))
        .use_write_connection()
}

// Only a one-way handle is safe to put into page props and route parameters.
pub fn device_handle(id: &str) -> String {
    use std::fmt::Write;
    let mut hash = String::with_capacity(64);
    for byte in Sha256::digest(id.as_bytes()) {
        write!(hash, "{byte:02x}").expect("string write");
    }
    hash
}

mod data;
pub use data::{Credentials, NewClient};
pub mod actions;
mod models;
pub mod queries;
pub use models::{Activity, Client, ClientPolicy};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Decision {
    Approve,
    Reject,
    Disable,
}

pub struct KeyStatus {
    pub kid: String,
    pub keys: usize,
    pub replicas: usize,
}
impl From<integration_he4rt::KeyStatus> for KeyStatus {
    fn from(status: integration_he4rt::KeyStatus) -> Self {
        Self {
            kid: status.kid,
            keys: status.keys,
            replicas: status.replicas,
        }
    }
}
pub mod authorization;
pub use models::{Attempt, Withdrawal};

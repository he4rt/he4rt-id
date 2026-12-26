pub mod actions;
pub mod authorization;
mod data;
pub mod issuer;
mod models;
pub mod queries;
mod scopes;

use base64::prelude::{BASE64_URL_SAFE_NO_PAD, Engine};
use sha2::{Digest, Sha256};

pub use data::{ClientProfile, Credentials, NewClient};
pub use models::{Activity, Attempt, Client, ClientPolicy, Grant, Withdrawal};
pub(crate) use models::{Code, SigningKey, Subject, Token};
pub use scopes::Scopes;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Decision {
    Approve,
    Reject,
    Disable,
}

pub struct KeyStatus {
    pub kid: String,
    pub keys: usize,
}

fn now() -> i64 {
    laravel::now().timestamp().as_second()
}

fn random() -> String {
    BASE64_URL_SAFE_NO_PAD.encode(rand::random::<[u8; 32]>())
}

fn digest(value: &str) -> String {
    hex::encode(Sha256::digest(value))
}

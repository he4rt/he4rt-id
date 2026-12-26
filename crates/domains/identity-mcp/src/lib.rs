mod draft;
pub use draft::Draft;
mod models;
pub mod oauth;
mod tokens;
mod tools;
pub use tools::{Agent, Guide, Guides};

pub use tokens::{Access, Connection, authenticate, connected, exchange, prune, revoke};

pub fn resource() -> String {
    format!("{}/mcp", identity::issuer::origin())
}

pub fn issuer() -> String {
    format!("{}/oauth/mcp", identity::issuer::origin())
}

fn now() -> i64 {
    laravel::now().timestamp().as_second()
}

fn random() -> String {
    use base64::{Engine, prelude::BASE64_URL_SAFE_NO_PAD};
    BASE64_URL_SAFE_NO_PAD.encode(rand::random::<[u8; 32]>())
}

fn hash(input: &str) -> String {
    use base64::{Engine, prelude::BASE64_URL_SAFE_NO_PAD};
    use sha2::{Digest, Sha256};
    BASE64_URL_SAFE_NO_PAD.encode(Sha256::digest(input))
}

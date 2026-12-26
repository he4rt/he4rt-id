use laravel::model::model;

use crate::Scopes;

/// The stable identifier that applications receive instead of the account's data.
#[model(table = "identity_subjects")]
pub struct Subject {
    pub id: u64,
    pub account: u64,
    pub subject: String,
}

/// Deleting a grant also deletes its codes and tokens.
#[model(table = "identity_grants")]
pub struct Grant {
    pub id: u64,
    pub account: u64,
    pub client_id: String,
    pub generation: String,
    #[default]
    pub scopes: String,
}

impl Grant {
    pub fn shared(&self) -> Scopes {
        Scopes::parse(&self.scopes).unwrap_or_default()
    }
}

#[model(table = "identity_codes")]
pub struct Code {
    pub id: u64,
    #[serde(skip)]
    pub hash: String,
    pub grant_id: u64,
    #[serde(skip)]
    pub payload: String,
    pub identity_version: i64,
    pub expires: i64,
}

#[model(table = "identity_tokens")]
pub struct Token {
    pub id: u64,
    #[serde(skip)]
    pub jti: String,
    pub grant_id: u64,
    pub identity_version: i64,
    pub expires: i64,
}

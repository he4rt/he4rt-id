use laravel::crypt::Encrypted;
use laravel::model::model;

#[model(table = "identity_keys")]
pub struct SigningKey {
    pub id: u64,
    pub kid: String,
    pub active: Option<bool>,
    #[serde(skip)]
    pub private_key: Option<Encrypted<String>>,
    pub jwk: String,
    pub retired_until: Option<i64>,
}

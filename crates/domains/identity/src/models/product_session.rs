use laravel::model::model;

#[model(table = "identity_product_sessions")]
pub struct ProductSession {
    pub id: u64,
    #[serde(skip)]
    pub hash: String,
    pub product: String,
    pub account: u64,
    pub identity_version: i64,
    #[serde(skip)]
    pub device: String,
    pub expires: i64,
}

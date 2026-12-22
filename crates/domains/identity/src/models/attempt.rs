use laravel::model::model;

#[model(table = "identity_attempts")]
pub struct Attempt {
    pub id: u64,
    pub flow: String,
    #[serde(skip)]
    pub binding: String,
    pub client_id: String,
    #[serde(skip)]
    pub payload: String,
    pub account: Option<u64>,
    pub stage: String,
    pub issued: i64,
    pub expires: i64,
}

#[model(table = "identity_withdrawals")]
pub struct Withdrawal {
    pub id: u64,
    pub account: u64,
    pub client_id: String,
}

use laravel::feature::flag;

#[flag(name = "accounts.registration")]
pub fn registration() -> bool {
    true
}

#[flag(name = "accounts.two_factor")]
pub fn two_factor() -> bool {
    false
}

pub const VERIFIED_USER: &str = "two_factor.verified_user";

pub async fn verification_required(user_id: u64, verified_user: Option<u64>) -> laravel::Result<bool> {
    Ok(verified_user != Some(user_id) && laravel::feature::active(two_factor).await?)
}

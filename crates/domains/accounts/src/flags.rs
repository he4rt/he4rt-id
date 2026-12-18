use laravel::feature::flag;

#[flag(name = "accounts.registration")]
pub fn registration() -> bool {
    true
}

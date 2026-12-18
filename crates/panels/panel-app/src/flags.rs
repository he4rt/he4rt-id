use accounts::User;
use laravel::feature::flag;

#[flag(name = "panel_app.compact_dashboard")]
pub fn compact_dashboard(_user: &User) -> bool {
    false
}

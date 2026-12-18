use laravel::feature::flag;

use crate::Team;

#[flag(name = "teams.member_directory")]
pub fn member_directory(_team: &Team) -> bool {
    false
}

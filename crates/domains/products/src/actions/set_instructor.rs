use super::enroll;
use crate::{ACADEMY, Member, Role};

/// Give or take the Academy's instructor role. The person may not have opened the Academy yet.
pub async fn set_instructor(subject: &str, instructor: bool) -> laravel::Result<bool> {
    let (current, next) = if instructor {
        enroll(ACADEMY, subject).await?;
        (Role::Student, Role::Instructor)
    } else {
        (Role::Instructor, Role::Student)
    };
    let changed = Member::query()
        .filter(Member::product.eq(ACADEMY) & Member::subject.eq(subject) & Member::role.eq(current))
        .update()
        .role(next)
        .await?;
    Ok(changed == 1)
}

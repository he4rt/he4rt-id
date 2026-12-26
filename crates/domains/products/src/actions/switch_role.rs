use crate::{ACADEMY, Member, Role, demonstration};

/// A member of the Academy changes their own role to try the demonstration. The Conf manages its roles.
pub async fn switch_role(member: &Member) -> laravel::Result<bool> {
    laravel::abort_unless(demonstration(), 403)?;
    if member.product != ACADEMY {
        return Ok(false);
    }
    let role = if member.role == Role::Instructor {
        Role::Student
    } else {
        Role::Instructor
    };
    let changed = Member::query()
        .filter(Member::id.eq(member.id) & Member::role.eq(member.role))
        .update()
        .role(role)
        .await?;
    Ok(changed == 1)
}

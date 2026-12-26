use crate::{ACADEMY, Member, Role, Selection};

pub async fn selections(member: &Member) -> laravel::Result<Vec<u8>> {
    Selection::query()
        .filter(Selection::member_id.eq(member.id))
        .order_by(Selection::entry)
        .pluck(Selection::entry)
        .await
}

/// The Academy's instructors among these subjects.
pub async fn instructors(subjects: &[String]) -> laravel::Result<Vec<String>> {
    Member::query()
        .filter(Member::product.eq(ACADEMY) & Member::role.eq(Role::Instructor) & Member::subject.is_in(subjects))
        .pluck(Member::subject)
        .await
}

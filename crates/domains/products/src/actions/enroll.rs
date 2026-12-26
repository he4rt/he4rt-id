use laravel::model::create;

use crate::{ACADEMY, Member, Role};

/// Find the member behind a subject, or create one with the product's initial role.
pub async fn enroll(product: &str, subject: &str) -> laravel::Result<Member> {
    let role = if product == ACADEMY {
        Role::Student
    } else {
        Role::Attendee
    };
    Member::first_or_create(
        Member::product.eq(product) & Member::subject.eq(subject),
        create!(Member { product, subject, role }),
    )
    .await
}

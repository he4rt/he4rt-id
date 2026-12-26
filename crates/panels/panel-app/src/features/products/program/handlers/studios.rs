use laravel::head::{self, Head};
use laravel::inertia;
use laravel::prelude::*;
use products::Role;

use super::super::data::ProgramPage;
use crate::shared::product::Visit;

pub async fn show(request: Request) -> laravel::Result<Response> {
    let visit = Visit::resolve(&request).await?;
    if visit
        .member
        .as_ref()
        .is_none_or(|member| member.role != Role::Instructor)
    {
        return Ok(visit.refuse("restricted").into_response());
    }
    head::merge(Head::new().title("Sala de instrutores"));
    Ok(
        inertia::render("program/studio", ProgramPage::resolve(&visit, None).await?)
            .without_ssr()
            .into_response(),
    )
}

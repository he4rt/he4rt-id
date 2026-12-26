use laravel::head;
use laravel::inertia;
use laravel::prelude::*;

use super::super::{data::ProgramPage, requests::ShowProgram};
use crate::shared::head::public;
use crate::shared::product::{Visit, cookie, session_cookie};

pub async fn show(Query(input): Query<ShowProgram>, request: Request) -> laravel::Result<Response> {
    let visit = Visit::resolve(&request).await?;
    // The ID ended this session elsewhere. Say so once and drop the cookie.
    let ended = visit.key.is_some() && visit.member.is_none();
    let notice = input.notice.as_deref().or(ended.then_some("login_required"));
    let description = if visit.product.id == products::ACADEMY {
        "Construa uma API de eventos em Rust em três aulas, da primeira rota aos testes."
    } else {
        "Três palestras da comunidade sobre os bastidores de aplicações reais. Monte sua agenda."
    };
    head::merge(public(description).title(visit.product.name));
    let page = inertia::render("program/show", ProgramPage::resolve(&visit, notice).await?).into_response();
    Ok(if ended {
        page.with_cookie(cookie(session_cookie(visit.product.id), String::new(), 0))
    } else {
        page
    })
}

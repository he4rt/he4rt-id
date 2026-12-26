use laravel::prelude::*;
use laravel::validation::ValidRequest;

use super::super::requests::UpdateSelection;
use crate::shared::product::Visit;

pub async fn update(Params(entry): Params<u8>, form: ValidRequest<UpdateSelection>) -> laravel::Result<Redirect> {
    let visit = Visit::resolve(form.request()).await?;
    let member = visit.member.as_ref().or_abort(403)?;
    laravel::abort_unless(products::actions::toggle_selection(member, entry).await?, 404)?;
    Ok(visit.redirect())
}

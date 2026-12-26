use laravel::prelude::*;
use laravel::validation::ValidRequest;

use super::super::requests::UpdateRole;
use crate::shared::product::Visit;

pub async fn update(form: ValidRequest<UpdateRole>) -> laravel::Result<Redirect> {
    let visit = Visit::resolve(form.request()).await?;
    let member = visit.member.as_ref().or_abort(403)?;
    products::actions::switch_role(member).await?;
    Ok(visit.redirect())
}

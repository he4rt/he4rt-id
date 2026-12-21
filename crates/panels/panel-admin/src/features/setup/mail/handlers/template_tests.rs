use laravel::container::Inject;
use laravel::prelude::*;
use notifications::mail::{actions, templates::Catalog};

use super::super::requests::CreateTemplateTest;
use super::templates;

pub async fn store(catalog: Inject<Catalog>, Valid(input): Valid<CreateTemplateTest>) -> laravel::Result<Redirect> {
    actions::send_template_test(&catalog, &input.template, &input.recipient).await?;
    let status = if laravel::config().mail.default == "log" {
        "Teste adicionado à fila para registro no log. Nenhum e-mail será entregue.".to_owned()
    } else {
        format!("Teste para {} adicionado à fila de envio.", input.recipient)
    };
    Ok(redirect!(templates::index, template = input.template).with("status", status))
}

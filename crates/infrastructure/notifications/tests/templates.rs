use laravel::mail::{self, Message};
use laravel::testing::prelude::*;
use notifications::mail::{
    actions,
    templates::{Catalog, Origin},
};
use std::fs;

fn isolated_views() -> Application {
    let root = tempfile::tempdir().unwrap();
    let path = root.path().to_owned();
    app::testing::configure()
        .with_config(move |config, _| config.app.base_path = path)
        .with_services(move |app| {
            app.instance(root);
        })
        .create()
}

#[laravel::test(app = isolated_views)]
async fn newly_added_views_are_discovered_without_a_registry_or_a_restart(_app: Application) -> laravel::Result<()> {
    let root = laravel::resolve::<tempfile::TempDir>().await?;
    assert_eq!(laravel::config().app.base_path, root.path());
    let catalog = laravel::resolve::<Catalog>().await?;
    let before = catalog.discover()?.len();
    let directory = laravel::config().app.resource_path("views/mail/orders");
    fs::create_dir_all(&directory)?;
    fs::write(directory.join("_footer.html"), "<p>Internal</p>")?;
    fs::write(
        directory.join("receipt.html"),
        r#"{% extends "laravel::mail.message" %}{% block content %}<p>{{ user.name }} · {{ order.id }}</p>{% endblock %}"#,
    )?;
    let entries = catalog.discover()?;
    assert_eq!(entries.len(), before + 1);
    let receipt = entries
        .iter()
        .find(|t| t.name == "mail.orders.receipt")
        .unwrap()
        .render()?;
    assert!(receipt.text().unwrap().contains("Marina · 1042"));

    fs::write(
        directory.join("receipt.preview.json"),
        r#"{"subject":"Recibo","order":{"id":25,"extra":"oculto"},"other":"oculto"}"#,
    )?;
    let customized = catalog
        .discover()?
        .into_iter()
        .find(|t| t.name == "mail.orders.receipt")
        .unwrap()
        .inspect()?;
    let variables = customized.variables;
    assert_eq!(variables.len(), 2);
    assert_eq!(variables[0].path, "order.id");
    assert_eq!(variables[0].value, 25);
    assert_eq!(variables[0].origin, Origin::Example);
    assert_eq!(variables[1].path, "user.name");
    assert_eq!(variables[1].value, "Marina");
    assert_eq!(variables[1].origin, Origin::Generated);
    assert!(customized.globals.contains(&"app_name".to_owned()));
    assert_eq!(customized.email.subject(), "Recibo");
    assert!(customized.email.html().unwrap().contains("Marina · 25"));
    fs::remove_file(directory.join("receipt.html"))?;
    assert_eq!(catalog.discover()?.len(), before);
    Ok(())
}

#[laravel::test(app = isolated_views)]
async fn template_tests_use_generated_samples_and_skip_broken_templates(_app: Application) -> laravel::Result<()> {
    let directory = laravel::config().app.resource_path("views/mail");
    fs::create_dir_all(&directory)?;
    fs::write(
        directory.join("receipt.html"),
        "<p>{{ user.name }} · {{ order.id }}</p>",
    )?;
    fs::write(directory.join("broken.html"), "{{ broken")?;
    let catalog = laravel::resolve::<Catalog>().await?;
    let mail = mail::fake();
    let recipient = "tester@example.org";
    assert!(
        actions::send_template_test(&catalog, "mail.broken", recipient)
            .await
            .is_err()
    );
    actions::send_template_test(&catalog, "mail.receipt", recipient).await?;
    mail.assert_queued_times::<Message>(1);
    mail.assert_queued_where::<Message>(|message| {
        message.has_to(recipient)
            && message.subject() == "[Teste] receipt"
            && message.html().is_some_and(|html| html.contains("Marina · 1042"))
            && message.text().is_some_and(|text| text.contains("Marina · 1042"))
    });
    Ok(())
}

#[laravel::test(app = isolated_views)]
async fn inspection_discovers_inputs_in_includes_and_ignores_local_names(_app: Application) -> laravel::Result<()> {
    let directory = laravel::config().app.resource_path("views/mail");
    fs::create_dir_all(directory.join("partials"))?;
    fs::write(directory.join("partials/address.html"), "<p>{{ customer.email }}</p>")?;
    fs::write(
        directory.join("order.html"),
        r#"{# {{ ignored }} #}
        {% set heading = "Pedido" %}{{ heading }}
        {% for item in items %}{{ item.name }}{% endfor %}
        {% include "mail.partials.address" %}"#,
    )?;
    let catalog = laravel::resolve::<Catalog>().await?;
    let order = catalog
        .discover()?
        .into_iter()
        .find(|t| t.name == "mail.order")
        .unwrap()
        .inspect()?;
    assert!(order.email.html().unwrap().contains("marina@example.org"));
    let names: Vec<_> = order.variables.iter().map(|v| v.path.as_str()).collect();
    assert_eq!(names, ["customer.email", "items"]);
    assert!(order.globals.is_empty());
    Ok(())
}

#[laravel::test(app = isolated_views)]
async fn malformed_preview_data_does_not_hide_the_inputs_or_affect_another_preview(
    _app: Application,
) -> laravel::Result<()> {
    let directory = laravel::config().app.resource_path("views/mail");
    fs::create_dir_all(&directory)?;
    fs::write(
        directory.join("broken.html"),
        "{{ app_name }} {{ user.name }} {{ total }}",
    )?;
    fs::write(directory.join("broken.preview.json"), "{")?;
    fs::write(directory.join("simple.html"), "<p>Sem variáveis</p>")?;
    let catalog = laravel::resolve::<Catalog>().await?;
    let entries = catalog.discover()?;
    let broken = entries.iter().find(|t| t.name == "mail.broken").unwrap();
    assert!(broken.inspect().is_err());
    assert_eq!(broken.input_names()?, ["total", "user.name"]);
    let simple = entries.iter().find(|t| t.name == "mail.simple").unwrap().inspect()?;
    assert!(simple.variables.is_empty());
    assert!(simple.globals.is_empty());
    Ok(())
}

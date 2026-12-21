use better_mail::templates::Catalog;
use laravel::testing::prelude::*;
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
        r#"{"subject":"Recibo","order":{"id":25}}"#,
    )?;
    let customized = catalog
        .discover()?
        .into_iter()
        .find(|t| t.name == "mail.orders.receipt")
        .unwrap()
        .render()?;
    assert_eq!(customized.subject(), "Recibo");
    assert!(customized.html().unwrap().contains("Marina · 25"));
    fs::remove_file(directory.join("receipt.html"))?;
    assert_eq!(catalog.discover()?.len(), before);
    Ok(())
}

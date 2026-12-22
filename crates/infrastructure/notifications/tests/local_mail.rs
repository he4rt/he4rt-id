#![cfg(unix)]

use std::fs;
use std::os::unix::fs::{PermissionsExt, symlink};

use laravel::auth::ResetPasswordEmail;
use laravel::config::app::Environment;
use laravel::mail::{self, Message};
use laravel::testing::prelude::*;
use tempfile::TempDir;

fn configured(identity: bool, production: bool) -> Application {
    let root = tempfile::tempdir().unwrap();
    let directory = root.path().join("mail");
    fs::create_dir(&directory).unwrap();
    fs::set_permissions(&directory, fs::Permissions::from_mode(0o700)).unwrap();

    let builder = if production {
        Application::configure()
            .for_testing(env!("CARGO_MANIFEST_DIR"))
            .with_providers(|providers| {
                providers.add(notifications::NotificationsServiceProvider);
            })
    } else {
        app::testing::configure()
    };
    builder
        .with_envs([
            ("MAIL_MAILER", "he4rt-local"),
            ("HE4RT_ID", if identity { "true" } else { "false" }),
            ("HE4RT_MAIL_DIR", directory.to_str().unwrap()),
        ])
        .with_config(move |config, _| {
            if production {
                config.app.env = Environment::Production;
            }
        })
        .with_services(move |app| {
            app.instance(root);
        })
        .create()
}

fn local() -> Application {
    configured(true, false)
}

fn production() -> Application {
    configured(true, true)
}

fn starter() -> Application {
    configured(false, false)
}

#[laravel::test(app = local)]
async fn native_reset_mail_arrives_in_private_files_only(app: Application) -> laravel::Result<()> {
    let root = laravel::resolve::<TempDir>().await?;
    let directory = root.path().join("mail");
    let url = "https://example.test/reset-password/synthetic?email=member%40example.test";
    for _ in 0..2 {
        mail::to("member@example.test")
            .queue(ResetPasswordEmail {
                url: url.into(),
                token: "synthetic".into(),
            })
            .await?;
    }
    let files = fs::read_dir(directory)?.collect::<Result<Vec<_>, _>>()?;
    assert_eq!(files.len(), 2);
    for file in files {
        assert_eq!(file.metadata()?.permissions().mode() & 0o777, 0o600);
        assert_eq!(file.path().extension().unwrap(), "json");
        let message: serde_json::Value = serde_json::from_slice(&fs::read(file.path())?)?;
        assert_eq!(message["to"], json!(["member@example.test"]));
        assert!(message["html"].as_str().unwrap().contains(url));
    }
    app.assert_database_count("mail_contents", 0).await;
    app.assert_database_count("mail_messages", 0).await;
    Ok(())
}

async fn refused() -> laravel::Result<()> {
    let root = laravel::resolve::<TempDir>().await?;
    let message = Message::new()
        .to("member@example.test")
        .subject("Test")
        .text("Private message");
    assert!(mail::send(message).await.is_err());
    assert_eq!(fs::read_dir(root.path().join("mail"))?.count(), 0);
    Ok(())
}

#[laravel::test(app = starter)]
async fn a_starter_cannot_write_identity_mail(_app: Application) -> laravel::Result<()> {
    refused().await
}

#[laravel::test(app = production)]
async fn production_cannot_write_identity_mail(_app: Application) -> laravel::Result<()> {
    refused().await
}

#[laravel::test(app = local)]
async fn mail_rejects_public_permissions_and_symlinks(_app: Application) -> laravel::Result<()> {
    let root = laravel::resolve::<TempDir>().await?;
    let directory = root.path().join("mail");
    fs::set_permissions(&directory, fs::Permissions::from_mode(0o755))?;
    refused().await?;
    fs::set_permissions(&directory, fs::Permissions::from_mode(0o700))?;
    let target = root.path().join("target");
    fs::rename(&directory, &target)?;
    symlink(&target, &directory)?;
    refused().await
}

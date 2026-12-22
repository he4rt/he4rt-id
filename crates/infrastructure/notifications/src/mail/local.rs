use std::fs;
use std::io::{ErrorKind, Write};
use std::os::unix::fs::{MetadataExt, PermissionsExt};
use std::path::{Path, PathBuf};

use laravel::config::{Config, Section, app::Environment};
use laravel::mail::{Email, SentMessage, Transport};
use serde_json::json;
use tempfile::NamedTempFile;

#[derive(Clone, Section)]
struct LocalMail {
    #[env("HE4RT_ID", default = false)]
    identity: bool,
    #[env("HE4RT_MAIL_DIR")]
    directory: Option<PathBuf>,
}

pub(crate) struct PrivateMailbox(PathBuf);

impl PrivateMailbox {
    pub(crate) fn from_config(config: &Config) -> laravel::Result<Self> {
        let settings = config.section::<LocalMail>();
        if !settings.identity || !matches!(config.app.env, Environment::Local | Environment::Testing) {
            return Err(laravel::Error::msg("Local mail requires a local He4rt ID instance."));
        }
        let path = settings
            .directory
            .as_ref()
            .filter(|path| path.is_absolute() && !path.starts_with(config.app.public_path("")))
            .ok_or_else(|| laravel::Error::msg("Set HE4RT_MAIL_DIR to an absolute directory outside public."))?;
        Ok(Self(path.clone()))
    }
}

impl Transport for PrivateMailbox {
    async fn send(&self, email: &Email) -> laravel::Result<SentMessage> {
        let directory = self.0.clone();
        let id = email.id().to_owned();
        let content = serde_json::to_vec_pretty(&json!({
            "to": email.to().iter().map(|recipient| recipient.email()).collect::<Vec<_>>(),
            "subject": email.subject(),
            "html": email.html(),
            "text": email.text(),
        }))?;
        laravel::task::spawn_blocking(move || deliver(&directory, &id, &content)).await?
    }
}

fn deliver(directory: &Path, id: &str, content: &[u8]) -> laravel::Result<SentMessage> {
    let metadata = fs::symlink_metadata(directory)?;
    if !metadata.is_dir() || directory.canonicalize()? != directory || metadata.mode() & 0o777 != 0o700 {
        return Err(laravel::Error::msg("Local mail requires a private directory (0700)."));
    }
    let mut file = NamedTempFile::new_in(directory)?;
    if metadata.uid() != file.as_file().metadata()?.uid() {
        return Err(laravel::Error::msg(
            "The mail directory must belong to the application user.",
        ));
    }
    file.as_file().set_permissions(fs::Permissions::from_mode(0o600))?;
    file.write_all(content)?;
    file.flush()?;
    // The framework reuses the same message UUID on retries.
    if let Err(error) = file.persist_noclobber(directory.join(format!("{id}.json")))
        && error.error.kind() != ErrorKind::AlreadyExists
    {
        return Err(error.error.into());
    }
    Ok(SentMessage::new(id))
}

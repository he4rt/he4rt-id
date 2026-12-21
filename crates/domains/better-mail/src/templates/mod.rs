mod examples;
mod inspection;

pub(crate) use inspection::configure;
pub use inspection::{Inspection, Origin, Variable};

use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

use laravel::auth::{ResetPasswordEmail, VerificationEmail};
use laravel::embed::Embedded;
use laravel::mail::{self, Email, Message};
use laravel::view::{self, view};

const RESET: &str = "laravel::auth.reset-password";
const VERIFY: &str = "laravel::auth.verify-email";
const URL: &str = "https://example.org/preview";

pub struct Package {
    pub namespace: &'static str,
    pub files: Embedded,
    pub paths: &'static [&'static str],
    pub register: bool,
}

pub struct Catalog {
    packages: Vec<Package>,
}

pub struct Template {
    pub name: String,
    pub title: String,
    source: String,
    example: Option<String>,
}

impl Catalog {
    pub fn new(packages: Vec<Package>) -> Self {
        Self { packages }
    }

    pub fn discover(&self) -> laravel::Result<Vec<Template>> {
        let root = laravel::config().app.resource_path("views");
        let mut entries = BTreeMap::new();
        for (name, title) in [(RESET, "Recuperação de senha"), (VERIFY, "Verificação de e-mail")] {
            if view::exists(name) {
                entries.insert(
                    name.to_owned(),
                    Template {
                        name: name.to_owned(),
                        title: title.to_owned(),
                        source: String::new(),
                        example: None,
                    },
                );
            }
        }
        for package in &self.packages {
            for path in package.paths {
                let Some(source) = package.files.get(path) else {
                    continue;
                };
                let sample = path.replace(".html", ".preview.json");
                let example = package
                    .files
                    .get(&sample)
                    .map(std::str::from_utf8)
                    .transpose()?
                    .map(str::to_owned);
                insert(
                    &mut entries,
                    package.namespace,
                    path,
                    std::str::from_utf8(source)?.to_owned(),
                    example,
                );
            }
        }
        // Application overrides replace the embedded item instead of adding a duplicate.
        scan(&root.join("mail"), "", "mail", &mut entries)?;
        let vendor = root.join("vendor");
        if vendor.is_dir() {
            for package in fs::read_dir(vendor)? {
                let package = package?;
                if package.file_type()?.is_dir() {
                    scan(
                        &package.path().join("mail"),
                        &package.file_name().to_string_lossy(),
                        "mail",
                        &mut entries,
                    )?;
                }
            }
        }
        Ok(entries.into_values().collect())
    }
}

fn scan(
    directory: &Path,
    namespace: &str,
    prefix: &str,
    entries: &mut BTreeMap<String, Template>,
) -> laravel::Result<()> {
    if !directory.is_dir() || directory.is_symlink() {
        return Ok(());
    }
    for entry in fs::read_dir(directory)? {
        let entry = entry?;
        let name = entry.file_name();
        let Some(name) = name.to_str().filter(|name| !name.starts_with('.')) else {
            continue;
        };
        let path = format!("{prefix}/{name}");
        let kind = entry.file_type()?;
        if kind.is_dir() {
            scan(&entry.path(), namespace, &path, entries)?;
        } else if kind.is_file() && name.ends_with(".html") {
            let file = entry.path();
            let sample = file.with_extension("preview.json");
            let example = if sample.is_file() && !sample.is_symlink() {
                Some(fs::read_to_string(sample)?)
            } else {
                None
            };
            insert(entries, namespace, &path, fs::read_to_string(file)?, example);
        }
    }
    Ok(())
}

fn insert(
    entries: &mut BTreeMap<String, Template>,
    namespace: &str,
    path: &str,
    source: String,
    example: Option<String>,
) {
    let Some(stem) = path.strip_suffix(".html") else { return };
    if stem
        .split('/')
        .any(|part| part.starts_with('_') || matches!(part, "partials" | "components" | "layouts"))
        || matches!(stem, "mail/layout" | "mail/components")
        || (namespace == "laravel" && stem == "mail/message")
    {
        return;
    }
    let mut name = stem.replace('/', ".");
    if !namespace.is_empty() {
        name = format!("{namespace}::{name}");
    }
    if !view::exists(&name) {
        return;
    }
    let title = example
        .as_deref()
        .and_then(|json| serde_json::from_str::<serde_json::Value>(json).ok())
        .and_then(|data| data.get("subject")?.as_str().map(str::to_owned))
        .unwrap_or_else(|| stem.rsplit('/').next().unwrap_or(stem).replace(['-', '_'], " "));
    entries.insert(
        name.clone(),
        Template {
            name,
            title,
            source,
            example,
        },
    );
}

impl Template {
    pub fn render(&self) -> laravel::Result<Email> {
        Ok(self.inspect()?.email)
    }

    fn render_with(&self, data: &serde_json::Map<String, serde_json::Value>) -> laravel::Result<Email> {
        match self.name.as_str() {
            RESET => mail::render(ResetPasswordEmail {
                url: URL.into(),
                token: "preview".into(),
            }),
            VERIFY => mail::render(VerificationEmail { url: URL.into() }),
            _ => {
                let subject = data
                    .get("subject")
                    .and_then(|value| value.as_str())
                    .unwrap_or(&self.title);
                mail::render(Message::new().subject(subject).view(view(&self.name, data)))
            }
        }
    }
}

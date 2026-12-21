use std::cell::RefCell;
use std::collections::BTreeSet;

use laravel::mail::Email;
use laravel::view::{Engine, Html, MiniJinja, Template, ViewConfig};
use serde::Serialize;
use serde_json::{Map, Value};

use super::{RESET, VERIFY, examples};

pub struct Inspection {
    pub email: Email,
    pub variables: Vec<Variable>,
    pub globals: Vec<String>,
}

#[derive(Serialize)]
pub struct Variable {
    pub path: String,
    pub origin: Origin,
    pub value: Value,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Origin {
    Mailable,
    Example,
    Generated,
}

#[derive(Default)]
struct Preview {
    name: String,
    dependencies: BTreeSet<String>,
    paths: BTreeSet<String>,
    values: Map<String, Value>,
}

tokio::task_local! {
    static PREVIEW: RefCell<Preview>;
}

pub(crate) fn configure(views: &mut ViewConfig) {
    views.engine("html", PreviewEngine(MiniJinja::new())).minijinja(|env| {
        if PREVIEW.try_with(|_| ()).is_ok() {
            env.set_path_join_callback(|name, _| {
                let _ = PREVIEW.try_with(|state| state.borrow_mut().dependencies.insert(name.to_owned()));
                name.into()
            });
        }
    });
}

struct PreviewEngine(MiniJinja);

impl Engine for PreviewEngine {
    fn render(&self, template: &Template<'_>) -> laravel::Result<Html> {
        if !PREVIEW
            .try_with(|state| state.borrow().name == template.name())
            .unwrap_or(false)
        {
            return self.0.render(template);
        }
        // Keep the preview's dependency tracking out of the application's cached environments.
        let html = MiniJinja::new().render(template);
        PREVIEW.with(|state| -> laravel::Result<()> {
            let mut state = state.borrow_mut();
            state.values = template.data_layers().view.clone();
            state.paths.extend(examples::paths(&template.source()?)?);
            for name in std::mem::take(&mut state.dependencies) {
                if let Ok(file) = template.finder().find(&name) {
                    state.paths.extend(examples::paths(&file.contents()?)?);
                }
            }
            Ok(())
        })?;
        html
    }
}

impl super::Template {
    pub fn input_names(&self) -> laravel::Result<Vec<String>> {
        let mut paths = examples::paths(&self.source)?;
        paths.retain(|path| examples::input(path));
        paths.sort();
        Ok(paths)
    }

    pub fn inspect(&self) -> laravel::Result<Inspection> {
        let example: Map<String, Value> = self
            .example
            .as_deref()
            .map(serde_json::from_str)
            .transpose()?
            .unwrap_or_default();
        let mut values = example.clone();
        examples::populate(&mut values, examples::paths(&self.source)?);
        let (email, preview) = self.capture(&mut values)?;
        let mut globals = Vec::new();
        let mut variables = Vec::new();
        for path in preview.paths {
            if let Some(value) = lookup(&preview.values, &path) {
                let origin = if matches!(self.name.as_str(), RESET | VERIFY) {
                    Origin::Mailable
                } else if lookup(&example, &path).is_some() {
                    Origin::Example
                } else {
                    Origin::Generated
                };
                variables.push(Variable {
                    path,
                    origin,
                    value: value.clone(),
                });
            } else if examples::global(&path) {
                globals.push(path);
            }
        }
        Ok(Inspection {
            email,
            variables,
            globals,
        })
    }

    fn capture(&self, values: &mut Map<String, Value>) -> laravel::Result<(Email, Preview)> {
        // A missing value can stop rendering before the next include is reached.
        let mut retries = 8;
        loop {
            let preview = Preview {
                name: self.name.clone(),
                ..Default::default()
            };
            let (email, preview) = PREVIEW.sync_scope(RefCell::new(preview), || {
                let email = self.render_with(values);
                (email, PREVIEW.with(RefCell::take))
            });
            match email {
                Ok(email) => return Ok((email, preview)),
                Err(error) => {
                    if retries == 0 || matches!(self.name.as_str(), RESET | VERIFY) {
                        return Err(error);
                    }
                    examples::populate(values, preview.paths.into_iter().collect());
                    if *values == preview.values {
                        return Err(error);
                    }
                    retries -= 1;
                }
            }
        }
    }
}

fn lookup<'a>(values: &'a Map<String, Value>, path: &str) -> Option<&'a Value> {
    let mut keys = path.split('.');
    let root = values.get(keys.next()?)?;
    keys.try_fold(root, |value, key| value.get(key))
}

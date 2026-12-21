use laravel::view::minijinja::Environment;
use serde_json::{Map, Value, json};

pub(super) fn paths(source: &str) -> laravel::Result<Vec<String>> {
    Ok(Environment::new()
        .template_from_str(source)?
        .undeclared_variables(true)
        .into_iter()
        .collect())
}

pub(super) fn global(path: &str) -> bool {
    matches!(path, "app_name" | "app_url" | "mail_logo" | "mail_text")
}

pub(super) fn input(path: &str) -> bool {
    let root = path.split('.').next().unwrap_or_default();
    !global(root)
        && !matches!(
            root,
            "mail"
                | "caller"
                | "loop"
                | "super"
                | "route"
                | "asset"
                | "url_for"
                | "now"
                | "range"
                | "csrf_token"
                | "csrf_field"
                | "session"
                | "old"
                | "error"
                | "feature"
                | "attributes"
                | "vendor_asset"
                | "vite"
                | "head"
                | "csp_nonce"
        )
}

pub(super) fn populate(values: &mut Map<String, Value>, mut paths: Vec<String>) {
    paths.sort_by_key(|path| std::cmp::Reverse(path.len()));
    for path in paths {
        if !input(&path) {
            continue;
        }
        let mut parts = path.split('.').peekable();
        let mut target = &mut *values;
        while let Some(key) = parts.next() {
            if parts.peek().is_none() {
                target.entry(key).or_insert_with(|| sample(key));
                break;
            }
            let Some(child) = target.entry(key).or_insert_with(|| json!({})).as_object_mut() else {
                break;
            };
            target = child;
        }
    }
}

fn sample(name: &str) -> Value {
    match name {
        "name" | "first_name" => json!("Marina"),
        "email" => json!("marina@example.org"),
        "minutes" => json!(60),
        "id" | "number" => json!(1042),
        "count" | "quantity" => json!(2),
        "price" | "total" | "amount" => json!(149),
        "items" | "products" | "lines" => json!([{"name":"Exemplo","quantity":2,"price":149}]),
        key if key.ends_with("url") || key.ends_with("link") => json!(super::URL),
        key if key.ends_with("_at") => json!("2026-01-15T12:00:00Z"),
        _ => json!(format!("[{name}]")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn populates_nested_variables_and_keeps_explicit_examples() -> laravel::Result<()> {
        let input = "{{ order.id }} {{ user.name }} {{ user.email }} {{ app_name }} {{ items }}";
        let mut values = serde_json::from_str(r#"{"user":{"name":"Exemplo"},"items":[1,2]}"#)?;
        populate(&mut values, paths(input)?);
        assert_eq!(values["order"]["id"], 1042);
        assert_eq!(values["user"]["name"], "Exemplo");
        assert_eq!(values["user"]["email"], "marina@example.org");
        assert_eq!(values["items"], json!([1, 2]));
        assert!(!values.contains_key("app_name"));
        Ok(())
    }
}

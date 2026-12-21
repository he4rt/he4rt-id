use laravel::view::minijinja::Environment;
use serde_json::{Map, Value, json};

pub(super) fn data(source: &str, example: Option<&str>) -> laravel::Result<Map<String, Value>> {
    let mut values: Map<String, Value> = example.map(serde_json::from_str).transpose()?.unwrap_or_default();
    let template = Environment::new();
    let mut paths: Vec<_> = template
        .template_from_str(source)?
        .undeclared_variables(true)
        .into_iter()
        .collect();
    paths.sort_by_key(|path| std::cmp::Reverse(path.len()));
    for path in paths {
        let mut parts = path.split('.').peekable();
        let mut target = &mut values;
        while let Some(key) = parts.next() {
            if matches!(
                key,
                "app_name"
                    | "app_url"
                    | "mail_logo"
                    | "mail"
                    | "loop"
                    | "super"
                    | "route"
                    | "asset"
                    | "url_for"
                    | "now"
                    | "range"
            ) {
                break;
            }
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
    Ok(values)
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
        let values = data(input, Some(r#"{"user":{"name":"Exemplo"},"items":[1,2]}"#))?;
        assert_eq!(values["order"]["id"], 1042);
        assert_eq!(values["user"]["name"], "Exemplo");
        assert_eq!(values["user"]["email"], "marina@example.org");
        assert_eq!(values["items"], json!([1, 2]));
        assert!(!values.contains_key("app_name"));
        Ok(())
    }
}

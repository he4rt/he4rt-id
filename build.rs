use std::fmt::Write;
use std::fs;
use std::path::Path;

fn main() {
    println!("cargo::rerun-if-changed=database/migrations");
    println!("cargo::rerun-if-changed=database/schema");

    // Laravel embeds package views but only exposes lookup by name. Keep the list
    // beside the embedded source so deployments don't need the Rust workspace.
    let mut packages = String::from("vec![");
    for group in ["domains", "infrastructure", "integrations", "panels"] {
        let directory = format!("crates/{group}");
        println!("cargo::rerun-if-changed={directory}");
        for entry in fs::read_dir(&directory).unwrap() {
            let entry = entry.unwrap();
            if !entry.file_type().unwrap().is_dir() {
                continue;
            }
            let name = entry.file_name().into_string().unwrap();
            let views = format!("{directory}/{name}/resources/views");
            let mail = Path::new(&views).join("mail");
            if mail.is_dir() {
                let mut paths = Vec::new();
                collect_views(&mail, "mail", &mut paths);
                paths.sort();
                let register = group != "panels";
                // Preserve existing overrides and queued views across the crate move.
                let name = if group == "infrastructure" && name == "notifications" {
                    "better-mail".to_owned()
                } else {
                    name
                };
                writeln!(packages, "Package {{ namespace: {name:?}, files: laravel::embed!({views:?}), paths: &{paths:?}, register: {register} }},").unwrap();
            }
        }
    }
    packages.push(']');
    let out = std::env::var_os("OUT_DIR").unwrap();
    fs::write(Path::new(&out).join("mail_packages.rs"), packages).unwrap();
}

fn collect_views(directory: &Path, prefix: &str, paths: &mut Vec<String>) {
    for entry in fs::read_dir(directory).unwrap() {
        let entry = entry.unwrap();
        let name = entry.file_name().into_string().unwrap();
        if name.starts_with('.') {
            continue;
        }
        let path = format!("{prefix}/{name}");
        let kind = entry.file_type().unwrap();
        if kind.is_dir() {
            collect_views(&entry.path(), &path, paths);
        } else if kind.is_file() && name.ends_with(".html") {
            paths.push(path);
        }
    }
}

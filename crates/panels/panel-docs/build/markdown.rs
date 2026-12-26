use std::fmt::Write;

// Each supported MDX component occupies its own line. Never interpret examples as markup.
pub fn render(mdx: &str) -> String {
    let mut output = String::new();
    let mut fence = None;
    let mut step = 0;
    let mut callout = false;
    for line in mdx.lines() {
        let tag = line.trim();
        if let Some(marker) = fence {
            if tag == marker {
                fence = None;
            }
            writeln!(output, "{line}").unwrap();
            continue;
        }
        if tag.starts_with("```") || tag.starts_with("~~~") {
            let marker = tag.as_bytes()[0];
            fence = Some(&tag[..tag.bytes().take_while(|&b| b == marker).count()]);
            writeln!(output, "{line}").unwrap();
            continue;
        }
        match tag {
            "<CardGrid>" | "</CardGrid>" | "<Parameters>" | "</Parameters>" | "</Response>" => {}
            tag if tag.starts_with("<Response ") => {
                writeln!(output, "**HTTP {}**", attribute(tag, "status")).unwrap();
            }
            "<Steps>" => step = 0,
            tag if tag.starts_with("<Step ") => {
                step += 1;
                writeln!(output, "### {step}. {}", attribute(tag, "title")).unwrap();
            }
            tag if tag.starts_with("<CodeTab ") => {
                writeln!(output, "**{}**", attribute(tag, "label")).unwrap();
            }
            tag if tag.starts_with("<Endpoint ") => {
                writeln!(output, "`{} {}`", attribute(tag, "method"), attribute(tag, "path")).unwrap();
            }
            tag if tag == "<Callout>" || tag.starts_with("<Callout ") => callout = true,
            "</Callout>" => callout = false,
            "</Steps>" | "</Step>" | "<CodeTabs>" | "</CodeTabs>" | "</CodeTab>" | "<Diagram>" | "</Diagram>" => {}
            tag if tag.starts_with('<') => panic!("unsupported documentation component: {tag}"),
            "" if output.is_empty() || output.ends_with("\n\n") => {}
            _ => {
                if callout && !line.is_empty() {
                    output.push_str("> ");
                }
                write_links(&mut output, line);
                output.push('\n');
            }
        }
    }
    assert!(fence.is_none(), "unclosed code block");
    output
}

// The same binary may run under different APP_URLs. Resolve local links when serving the article.
fn write_links(output: &mut String, mut line: &str) {
    while let Some((text, rest)) = line.split_once("](/") {
        let Some((target, after)) = rest.split_once(')') else {
            break;
        };
        let path = target.split(['#', '?']).next().unwrap();
        output.push_str(text);
        output.push_str("]({origin}/");
        output.push_str(path);
        if (path == "docs" || path.starts_with("docs/")) && !path.contains('.') {
            output.push_str(".md");
        }
        output.push_str(&target[path.len()..]);
        output.push(')');
        line = after;
    }
    output.push_str(line);
}

fn attribute<'a>(tag: &'a str, name: &str) -> &'a str {
    tag.split_once(&format!(" {name}=\""))
        .and_then(|(_, value)| value.split_once('"'))
        .map(|(value, _)| value)
        .unwrap_or_else(|| panic!("missing {name} on {tag}"))
}

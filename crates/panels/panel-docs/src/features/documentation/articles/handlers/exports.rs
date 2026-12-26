use std::fmt::Write;

use super::super::data::{Article, NAVIGATION, articles};

pub async fn index() -> String {
    let config = laravel::config();
    let origin = config.app.url.trim_end_matches('/');
    let mut output = String::from("# He4rt ID\n\n> Guias e referência para integrar apps da comunidade ao He4rt ID.\n");
    for section in NAVIGATION {
        writeln!(output, "\n## {}\n", section.title).unwrap();
        for article in section.pages {
            writeln!(
                output,
                "- [{}]({origin}{}) — {}",
                article.title,
                article.markdown_path(),
                article.description
            )
            .unwrap();
        }
    }
    writeln!(
        output,
        "\n## Todos os guias\n\n- [Documentação completa]({origin}/llms-full.txt)"
    )
    .unwrap();
    output
}

pub async fn show() -> String {
    articles().map(Article::markdown).collect::<Vec<_>>().join("\n---\n\n")
}

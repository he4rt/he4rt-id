# Project Rules Index

Before you plan or edit, find every row whose globs match the path, and read that rule file. Then run `grep -rin 'keyword' .ai/rules` to catch what a path match misses.

| Applies to | Rule file |
| --- | --- |
| Cargo.toml, crates/*/Cargo.toml, crates/server/**, src/lib.rs, src/app.rs, vite.config.ts, tsconfig.json | .ai/rules/architecture.md |
| src/domains/**, database/** | .ai/rules/domains.md |
| crates/panel-*/src/**, crates/panel-*/resources/views/**, src/routes/** | .ai/rules/panels.md |
| crates/panel-*/resources/**, resources/** | .ai/rules/panels-js.md |
| crates/panel-*/src/features/**/requests.rs, crates/panel-*/src/features/**/requests/**, src/domains/*/rules/** | .ai/rules/validation.md |
| tests/**, crates/*/tests/**, src/testing.rs | .ai/rules/tests.md |
| .ai/rules/** | .ai/rules/rules.md |

A new file, feature, domain or crate always needs `.ai/rules/architecture.md` too.

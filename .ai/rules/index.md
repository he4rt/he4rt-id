# Project Rules Index

Read every matching rule before planning or editing. Braces list alternatives. Run `grep -rin 'keyword' .ai/rules` with the relevant terms too. A new file, feature, domain or crate always needs [architecture.md](architecture.md).

| Applies to | Rule file |
| --- | --- |
| `Cargo.toml`, `crates/**/Cargo.toml`, `crates/server/**`, `src/**`, `packages/**`, `crates/**/src/lib.rs`, `crates/**/src/provider.rs`, `database/**`, `build.rs`, `vite.config.ts`, `tsconfig.json` | [.ai/rules/architecture.md](architecture.md) |
| `crates/infrastructure/**` | [.ai/rules/architecture.md](architecture.md), [.ai/rules/integrations.md](integrations.md), [.ai/rules/workflows.md](workflows.md) |
| `crates/domains/**`, `database/**` | [.ai/rules/domains.md](domains.md) |
| `crates/integrations/**`, `crates/domains/*/src/contracts.rs`, `crates/domains/*/src/contracts/**` | [.ai/rules/integrations.md](integrations.md) |
| `**/src/flags.rs`, `**/src/flags/**`, `src/config/features.rs`, `.env.example`, `crates/domains/feature-flags/**`, `**/setup/feature_flags/**`, `**/setup/feature_flags.rs`, `**/setup/feature-flags/**`, `database/migrations/*{features,flag_changes}*`, `**/tests/**/*feature_flags*.rs` | [.ai/rules/feature-flags.md](feature-flags.md) |
| `**/src/{workflows,jobs,events,listeners}.rs`, `**/src/{workflows,jobs,events,listeners}/**`, `src/console/**`, `database/migrations/*workflow*`, `**/tests/**/*{workflow,job,listener}*.rs` | [.ai/rules/workflows.md](workflows.md) |
| `crates/panels/panel-*/src/**`, `crates/panels/panel-*/resources/views/**`, `src/routes/**` | [.ai/rules/panels.md](panels.md) |
| `crates/panels/panel-*/resources/**`, `resources/**`, `vite.config.ts`, `tsconfig.json` | [.ai/rules/panels-js.md](panels-js.md) |
| `DESIGN.md`, `resources/**`, `crates/panels/panel-*/resources/**`, `.storybook/**`, `scripts/design/**`, `package.json`, `{vite,vitest}.config.ts`, `tsconfig.json` | [.ai/rules/design-system.md](design-system.md) |
| `crates/panels/panel-*/src/features/**/requests.rs`, `crates/panels/panel-*/src/features/**/requests/**`, `crates/domains/*/src/rules.rs`, `crates/domains/*/src/rules/**` | [.ai/rules/validation.md](validation.md) |
| `tests/**`, `crates/**/tests/**`, `src/testing.rs` | [.ai/rules/tests.md](tests.md) |
| `.ai/rules/**`, `AGENTS.md` | [.ai/rules/rules.md](rules.md) |

Read [workflows.md](workflows.md) wherever code dispatches, starts or resumes work. Read [integrations.md](integrations.md) for provider bindings and incoming webhooks, including routes outside an integration crate. Read [feature-flags.md](feature-flags.md) when defining, checking or changing a flag.

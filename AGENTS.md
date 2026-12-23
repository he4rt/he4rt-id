# Laravel for Rust Application

This is a full-stack Laravel for Rust application with an Inertia + React + TypeScript + Tailwind frontend.

## Project Rules

The rules of this project are in `.ai/rules`, one file for each area. Before you enter plan mode or create or edit any file, you MUST:

1. Open @.ai/rules/index.md. It maps file globs to rule files.
2. Read every rule file whose globs cover the paths in scope.
3. Run `grep -rin 'keyword' .ai/rules` to catch what a path match alone misses.
4. Before any UI work, read and follow the root [DESIGN.md](DESIGN.md) and [design system rules](.ai/rules/design-system.md).

Do not write code until you have read every matching rule, and follow them all. This applies to subagents too: tell each one to read `.ai/rules/index.md` first.

When two sources disagree, this is the order: `.ai/rules`, then this file, then the skills in `.agents/skills`. The skills come from the framework and describe its default layout. The docs of the installed `laravel-rust` version always decide how an API works.

## Architecture

Follow [architecture.md](.ai/rules/architecture.md) for the workspace layout and dependency directions.

- `src/` holds Laravel application setup and global concerns. `crates/server/` assembles the binary and registers panels.
- `crates/domains/<domain>/` owns [business behavior](.ai/rules/domains.md), including [events, jobs and workflows](.ai/rules/workflows.md).
- `crates/infrastructure/notifications/src/mail/` owns the shared mail archive, provider contracts and delivery tracking. Keep each notification channel in its own module.
- `crates/integrations/integration-<provider>/` owns [provider clients and adapters](.ai/rules/integrations.md).
- `crates/panels/panel-<name>/` groups [Rust](.ai/rules/panels.md) and [React](.ai/rules/panels-js.md) by feature. Suggest a group when planning a feature. Shared React code and styles live in `resources/`.
- [DESIGN.md](DESIGN.md) defines the global theme. Follow the [design system](.ai/rules/design-system.md) for shared components and panel variations.
- Define [feature flags](.ai/rules/feature-flags.md) in the owning crate’s `src/flags.rs`. The admin panel manages them through the `feature-flags` domain.
- `database/` holds migrations, seeders and schema for all domains. See [tests.md](.ai/rules/tests.md) for package and application tests.
- `README.md` documents setup, user flows and customization points.

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run one panel's tests: `cargo test -p panel-app`
- Run app commands: `cargo laravel <command>` (e.g. `cargo laravel route:list`, `cargo laravel list`, `cargo laravel migrate`). The global `laravel` CLI does not work with this layout.
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Preview the component catalog with `npm run storybook`. Check the theme with `npm run design:check` and run browser tests with `npm run test:stories`.
- Typecheck frontend: `npm run types:check`
- Lint/format frontend: `npm run check` / `npm run check:fix`
- Build frontend assets: `npm run build` (or `npm run build:ssr` for SSR)

## In an Orb

`.agents/setup` installs the toolchains and dependencies, creates `.env` and the SQLite database, and compiles the workspace and `apps/issuer`. Times below are for two CPUs with warm builds.

- Start the starter app, queue, asset watcher and Storybook with `amp orb services ensure`. It prints the portal URLs. Read logs with `amp orb service logs <web|queue|assets|storybook>`. Create an account at `/register`.
- Reload the page after a frontend change. The `assets` service rebuilds `public/build`. Do not run `npm run dev:vite` for a portal, because browsers cannot load its modules from there.
- Start the He4rt ID pilot with `./scripts/he4rt-id up`. It takes about 30 seconds after setup. Then `./scripts/he4rt-id test` runs its browser suites in about 4 minutes. The pilot has no portal, because its hosts are fixed to `*.he4rt.localhost`. Open them with `agent-browser`, or show them to a person in the Desktop tab, which starts the pilot and opens it. On a 4 GB orb, stop the starter services first.
- `cargo test --workspace --locked` takes about 30 seconds and `npm run test:stories` about 45 seconds.

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` — Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
- `upgrading-laravel-rust` — Upgrading `laravel-rust` to the latest release and applying applicable changes from the bundled `docs/upgrade.md`.

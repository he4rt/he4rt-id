# Architecture

Build one application in a Cargo workspace. Keep Laravel setup in the root library and group product crates by responsibility.

## Workspace dependencies

| Package | Path | Allowed runtime dependencies in this workspace |
| --- | --- | --- |
| `he4rt-id` (library `app`) | `src/` | Domains, infrastructure and integrations |
| `<domain>` | `crates/domains/<domain>/` | Public APIs of other domains, infrastructure and standalone integration clients |
| `<capability>` | `crates/infrastructure/<capability>/` | Laravel and third-party libraries |
| `integration-<provider>` | `crates/integrations/integration-<provider>/` | The domain or infrastructure crate that owns the contract |
| `panel-<name>` | `crates/panels/panel-<name>/` | Domains and infrastructure |
| `server` | `crates/server/` | `app` and enabled panels |

- Give each domain, infrastructure service, integration and panel its own `Cargo.toml` and `src/lib.rs`. Group directories hold packages. Create them only when there is code to own.
- Import each domain directly by its crate name, such as `accounts`.
- Keep dependencies acyclic. Panels never depend on other panels. A domain never imports a panel or the root app. See [integrations.md](integrations.md) for the two ways to connect a provider.
- Keep shared metadata and dependencies in `[workspace.package]` and `[workspace.dependencies]`. Enable only the Laravel features a package needs. Keep Inertia out of domain, infrastructure and integration manifests.
- List `crates/server` and populated groups in both `members` and `default-members`. Add `crates/integrations/*` with the first integration. Keep the root package in `default-members`. Check workspace and individual package builds.

## Application and registration

- Keep `[lib] name = "app"`. Use `src/app.rs` for application configuration, health checks, migrations, schema, authentication guards and domain, infrastructure or integration providers. Keep auth page discovery in `with_auth` for `panel_app`.
- Keep shared configuration in `src/config/`, operational commands and the global schedule in `src/console/`, and application-wide events and reactions in `src/events/` and `src/listeners/`. Routes outside panels belong in `src/routes/`.
- Keep migrations, seeders and schema in the root `database/migrations/`, `database/seeders/` and `database/schema/`. Mount the seeders module from `src/lib.rs` when adding seeders. Use the owning domain's models and factories.
- Add `src/provider.rs` to a domain or integration when it needs registrations. Export its provider from `src/lib.rs` and register it through `with_providers` in the application. Models, actions and queries alone need no provider.
- In a package provider, use `app.discover(env!("CARGO_CRATE_NAME"))` in `register` for attributed services, listeners, commands and scheduled tasks. Discover package config sections separately in `config`. Declare all modules so Rust compiles them.
- Keep the binary in `crates/server/src/main.rs`. Register panel providers there. Give each panel one optional dependency and matching Cargo feature, enabled by default. Preserve single-panel builds such as `cargo run -p server --no-default-features --features panel-admin`.
- Use `cargo laravel <command>` from the workspace root. The global CLI expects a binary in the root package.

## Shared infrastructure

Use `crates/infrastructure/<capability>/` for services shared across domains and panels. Keep business decisions in the calling domain. An infrastructure crate never depends on a panel, application, business domain or its own provider adapter.

Group notification code by channel in `crates/infrastructure/notifications/src/`. Keep the archive, synchronization, templates and contracts in `mail/`. Add another channel when it has an implementation. Follow [integrations.md](integrations.md) for provider adapters and [workflows.md](workflows.md) for stable job names. Keep migrations at the root.

## Packages for other applications

Each directory in `packages/<name>/` is a product of its own, such as `laravel-he4rt-id-sdk`. It has its own manifest, version, changelog, license, tests and documentation. It never depends on this workspace, and this workspace never depends on it.

- Follow the tools and style of the package's language. For PHP, `composer test` must pass inside the package.
- A package knows only the public HTTP contract of He4rt ID. When that contract changes, run its browser test, such as `npm run test:laravel`.

## Panels

| Panel | Audience | Routes |
| --- | --- | --- |
| `panel-app` | Public landing and guest authentication | `/`, `/login`, `/register`, `/forgot-password`, `/reset-password/{token}` |
| `panel-app` | Authenticated users | `/app` |
| `panel-app` | Developers and visitors of published apps | `/app/developers`, `/apps/{client_id}` |
| `panel-docs` | Community app developers and agents | `/docs`, `/docs.md`, `/docs/*`, `/llms.txt`, `/llms-full.txt` |
| `panel-admin` | Administrators | `/admin` |

Create a panel only for a distinct audience and route set. Use a feature group for a new section. Follow [panels.md](panels.md) and [panels-js.md](panels-js.md) for the internal structure.

When adding or moving a panel, update the server dependency, the root view's Vite entry, Vite inputs, SSR and refresh paths, TypeScript includes, Tailwind sources and formatter globs together. Keep the customization paths in `README.md` current.

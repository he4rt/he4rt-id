# Architecture

Domains live in `src/`. Each panel is its own crate in `crates/`. A small `server` crate joins them in one binary.

```text
              crates/server          main.rs: registers the panels
               │         │
       ┌───────▼───┐ ┌───▼─────────┐
       │ panel-app │ │ panel-admin │  routes, handlers, requests, queries, pages
       └───────┬───┘ └───┬─────────┘
               │         │
            ┌──▼─────────▼──┐
            │  src/ (`app`) │        domains: models, actions, policies, rules
            └───────────────┘
```

## Dependencies

| Crate | Path | Can import |
| --- | --- | --- |
| `app` (package `laravel-rust-starter`) | `src/` | nothing from `crates/` |
| `panel-app` | `crates/panel-app/` | `app` |
| `panel-admin` | `crates/panel-admin/` | `app` |
| `server` | `crates/server/` | `app` and every panel |

- A domain never imports a panel. Cargo refuses it as a cyclic dependency.
- A panel never imports another panel. Never add a `panel-*` dependency to a panel's `Cargo.toml`.
- `main.rs` stays in `crates/server`. The root package cannot hold it: the binary needs the panels, and the panels need the root package.
- Keep `[lib] name = "app"` in the root package. Laravel finds commands, listeners, jobs, services and config sections of the crate named `app` by itself. A panel calls `app.discover(env!("CARGO_CRATE_NAME"))` in its provider to get the same.
- `server` has one Cargo feature for each panel, and all of them are on by default. To build only one:

```shell
cargo run -p server --no-default-features --features panel-admin
```

## Where a thing goes

| I need to write | Path |
| --- | --- |
| A change of state | `src/domains/<domain>/actions/<verb_noun>.rs` |
| A table as a model, with its policy and factory | `src/domains/<domain>/models/<model>.rs` |
| A read with two or more callers | `src/domains/<domain>/queries/<verb_noun>.rs` |
| A read that only one panel shows | `queries.rs` of the feature |
| An endpoint | `handlers/<resource>.rs` of the feature |
| The input of an endpoint | `requests.rs` of the feature |
| The shape of a page's props | `data.rs` of the feature |
| A page | `crates/panel-<panel>/resources/js/features/<group>/<feature>/pages/<page>.tsx` |
| Rust code that two features of a panel use | `crates/panel-<panel>/src/shared/` |
| React code that both panels use | `resources/js/` (alias `@`) |
| A command, the schedule, config | `src/console/`, `src/config/` |

To find code, start from the name. An action file has the name of its function, so `ls src/domains/*/actions/` lists everything the system can do, and `cargo laravel route:list` shows the handler of each URL.

## Panels

| Panel | Who | URL |
| --- | --- | --- |
| `panel-app` | Public landing and guest authentication pages | `/`, `/login`, `/register`, `/forgot-password`, `/reset-password/{token}` |
| `panel-app` | Authenticated users | `/app` |
| `panel-admin` | Administrators | `/admin` |

- A panel is a crate only when its audience and its routes are different. A new section of a panel is a group, not a crate.

## Adding a panel

1. Create `crates/panel-<name>` with the structure in `.ai/rules/panels.md`. Copy `lib.rs`, the middleware, the root view and `app.tsx` from `panel-admin`, and change the names.
2. Add a feature for it to `crates/server/Cargo.toml`, and its provider to `main.rs`.
3. Add its `app.tsx` to `input` in `vite.config.ts`.

Versions and shared dependencies come from `[workspace.package]` and `[workspace.dependencies]` in the root `Cargo.toml`.

## Commands

Use `cargo laravel <command>` (an alias in `.cargo/config.toml`). The global `laravel` CLI needs the binary in the root package, so here it says "the application has no binary".

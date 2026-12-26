# Tests

Test each behavior in the package that owns it. Use the root suite when the behavior spans domains or belongs to the application.

| Behavior | Location |
| --- | --- |
| Action, query, policy, job, listener or workflow | `crates/domains/<domain>/tests/` |
| Provider requests, payload mapping and adapter errors | `crates/integrations/integration-<provider>/tests/` |
| Panel endpoint | `crates/panels/panel-<panel>/tests/<group>_<feature>.rs` |
| Behavior across enabled panels | `crates/server/tests/` |
| Public API, application setup or collaboration across domains | Root `tests/` |
| Sign-in journeys that need a real browser and server | `tests/browser/identity.mjs` |

## Setup

- Run `cargo test -p <package>` to check a package in isolation and `cargo test --workspace --locked` for the full application.
- Use a fresh test application for each test that needs Laravel. Keep application helpers and test-only features out of runtime dependencies. Use the root migrations and isolated test database for persisted behavior. Never duplicate schema setup inside a crate.
- Build panel tests with `app::testing::configure()` and that panel's provider. Share the creation function in `tests/common/mod.rs` when multiple test files use it.
- Use the owning model's factory and invent test data. Never copy real names, phone numbers, messages or provider payloads.

## Coverage

- For each endpoint cover guests, denied actors, another account's records, invalid input and success where applicable. Test business decisions directly on the action. Test the response and observable effects through the panel.
- Assert the props the page reads and use `missing(..)` for private fields. Component assertions alone cannot verify a panel page exists. Check the page in a browser and keep `resources/js/pages` absent.
- Test integrations against the Laravel HTTP client fake. Check mapping, failures and any idempotency key. Cover invalid signatures, duplicate deliveries and stale callbacks at the webhook boundary.
- Test jobs, listeners and scheduled operations directly. Fake external effects and assert the resulting state. Keep the fake handle alive for the assertion.
- Use `workflow::fake()` to check that an endpoint starts the intended workflow. Exercise the actual process with `app.workflow(..)`. Use `run.resume(..)` for decisions and `app.travel(..)` with `run.advance()` for delays.
- Cover applicable rejection, timeout, early delivery, retry and compensation paths. Verify that completed steps keep their results and retries cannot duplicate a business effect. Follow [workflows.md](workflows.md) for persisted names.

Use the `testing-laravel-rust-apps` skill for framework test APIs.

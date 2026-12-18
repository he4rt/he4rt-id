# Domains

Give each business domain a crate in `crates/domains/<domain>/`. The domain owns the meaning of its tables, its business rules and its state changes. [Architecture](architecture.md) defines database file locations and package registration.

## Public API

- Expose the types and operations callers need through `src/lib.rs`. Keep implementation modules private. Use `accounts` as the reference for model exports and actions.
- Call another domain's public actions and queries for synchronous work. Never write directly to another domain's tables. Use [events](workflows.md) for independent reactions and [contracts](integrations.md) for interchangeable providers.
- Keep HTTP requests, redirects, response statuses, Inertia props and vendor payloads outside the domain. Pass the actor, bound models and operation data explicitly.

## Modules under src/

Add a module when the domain needs it. Keep small groups of related types in one file. Split them into a directory as responsibilities grow.

| Module | Responsibility |
| --- | --- |
| `models/` | One file per model with its relationships, scopes, hooks, local enums, policy and factory |
| `actions/` | One public async function per operation. Match the file and function names, as in `update_profile.rs` and `update_profile` |
| `queries/` | Named reads shared by multiple callers. Keep page-specific reads in the feature |
| `rules/` | Reusable business validation. See [validation.md](validation.md) for request checks |
| `data` | Typed input and output for business operations |
| `enums` | Enums shared by multiple parts of this domain |
| `errors` | Typed business refusals that callers can handle |
| `value_objects` | Values with their own behavior or constraints. Use `db::Embed` when a value such as `Money` spans several model columns |
| `events`, `listeners`, `jobs`, `workflows/` | Domain events, reactions, queued tasks and durable processes. Follow [workflows.md](workflows.md) |
| `notifications`, `mail` | Domain notifications and mailables. Keep transport configuration in the application |
| `flags` | [Feature flags](feature-flags.md) for capabilities owned by this domain |
| `contracts` | Traits for capabilities the domain consumes |
| `services` | Services that hold configuration, state or dependencies. Use plain functions for stateless logic |

## Writes and authorization

- A handler may perform a single write with one caller and no business rules. Move decisions and multi-step writes into actions. Return the changed model or `()` and map refusals at the HTTP boundary.
- Keep invariants in the action or model even when a form validates them. Use a transaction for writes that must succeed together. Enforce constraints in the database where possible. Keep SQLite migrations portable to PostgreSQL.
- Account for writes that bypass model hooks and events. Query-level updates and deletes, `insert` and `upsert` skip both.
- Re-export each model, its policy and factory. Put abilities in the model's `#[policy]` block and helpers in a separate impl.
- Use `UserPolicy::access_admin` for administrator access. Registration and profile input must never grant privileges.

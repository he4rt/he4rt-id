# Feature flags

Define each flag where the behavior lives. Use Laravel's `#[flag]` and give it an explicit, stable `<owner>.<name>` in snake_case. A change to the stored name or scope requires a plan for existing values.

| Behavior | Definition | Stored name |
| --- | --- | --- |
| Business capability | `crates/domains/<domain>/src/flags.rs` | `accounts.registration` |
| Presentation in one panel | `crates/panels/panel-<name>/src/flags.rs` | `panel_app.compact_dashboard` |
| Application-wide behavior owned by the root application | `src/flags.rs` | `app.<name>` |

- Declare the module in its crate. Split a growing module into `flags/` by topic. Reserve `features/` for panel pages and their handlers.
- Use the owner's typed flag in application code. Keep decisions about changing providers in the consuming domain. Integrations should receive the chosen operation.
- For an on/off decision use a boolean. For variants use a typed `Option<T>` with a stable serialized representation. Keep secrets and personal data out of variants.

## Scope and enforcement

- Choose one scope per flag. Use no parameter for a global value, `&Team` for a team and `&User` for an individual account. Use the stable `team|<id>` key from `Team::feature_key`. Resolve the current team through membership before checking the flag. Use `Option<&User>` only when all guests should share a stored decision.
- Add another scope only with a real owner, a stable `HasFeatures` key and explicit access rules. A missing assignment runs the definition. There is no implicit fallback between users, teams and global values.
- Enforce availability on the server, including direct writes. Use `RequireFeature` for a whole route group. Keep authorization in policies and business invariants in the domain. A rollout cannot grant access.
- Pass only the resolved values a page uses in its typed `flags` prop. Avoid evaluating an entire scope for shared Inertia props.
- Record a rollout choice that affects a [workflow](workflows.md) branch inside a named step. Reuse its result on replay. Check current safety constraints at the operation itself.

## Administration and storage

- Manage flags in `panel-admin` under `setup/feature_flags`. List the linked definitions with `feature::defined()`. Read stored values without evaluating missing flags. Viewing an account must never enroll it in an experiment.
- Send changes through `feature_flags::actions::change_flag`. The `feature-flags` domain owns administrative changes and history. It resolves names with `feature::find`, checks the actor, scope, target and value, and uses Laravel's mutation methods.
- Use the database store on the default connection. Commit the change and audit entry together. Record the actor, target, flag name, operation and time. Omit variant contents. Keep migrations in the [root database directory](architecture.md).
- Use `forget` to let the next check run the definition again. Changing a default only affects unassigned scopes. Bulk updates through `feature::everyone()` only affect stored entries.
- Retire a flag after all callers and active workflows stop using it. Prefer cleanup by name. Run `feature:purge --except-defined` only with every owning package linked, since a partial build omits other panels' flags.
- Test both branches with `feature::fake` or `feature::fake_using`. Use the database store for tests of administration, scope isolation and rollback. See [tests.md](tests.md).

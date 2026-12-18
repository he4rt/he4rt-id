# Events, queues and workflows

Keep business operations in [domain actions](domains.md). Choose the smallest mechanism that preserves the required behavior.

| Need | Use | Example |
| --- | --- | --- |
| Change business state | Action | `approve_verification` |
| Announce a fact | Event in the domain where it happened | `VerificationApproved` |
| React independently | Listener in the domain that owns the reaction | `send_approval_notice` |
| Run one task with durable retries | Job | `SyncApplicant` |
| Coordinate steps across retries, delays or external decisions | Workflow | `VerifyIdentity` |

Keep scheduled callbacks thin. Delegate to an action, job or workflow. Dispatch external effects after the transaction commits. Keep writes that must roll back together in the same transaction. Never repeat committed writes just because an after-commit callback failed.

## Persisted names

Set an explicit `name` on `#[workflow]`, `#[job]` and `#[listener(queued)]` from the first release. Use a stable lowercase domain namespace and snake_case operations. Keep names independent of Rust module paths and vendor names.

| Identifier | Pattern | Example |
| --- | --- | --- |
| Workflow | `<domain>.<verb_noun>` | `kyc.verify_identity` |
| Job | `<domain>.<verb_noun>` | `kyc.sync_applicant` |
| Queued listener | `<domain>.<verb_noun>` | `kyc.send_approval_notice` |
| Step | `<verb_noun>` | `create_applicant` |
| Wait token | `<domain>.<id>.<event>` | `kyc.123.decision` |

- Give each step a unique name within its run. Include a stable item key for repeated steps.
- Preserve stored names and serialized payload compatibility across refactors. Preserve the old path as the explicit name if work already queued under that path still exists.
- Renaming a recorded step can repeat its side effects. Keep its name and output readable by active runs. For an incompatible flow, introduce a distinct workflow name and retain the old implementation until its runs finish.

## Replay and failure

- Put each workflow in `src/workflows/<verb_noun>.rs` in its domain. Let `handle` coordinate actions. Pass owned inputs and prefer record IDs. Keep authoritative business state in domain tables.
- Keep replay deterministic. Branch on inputs and recorded results. Put database reads and writes, API calls, clock reads and randomness inside named `run.step` calls. Use the run's sleep and wait operations for pauses.
- Make effects idempotent. A worker can stop after a remote success and before recording the result. Inside a step, use `workflow::current_step()` to get the stable `step.key()` for providers that support idempotency. Protect the business operation across separate runs too.
- Set timeouts, retry limits and backoff for external work. Retry transient failures. Treat expected decisions such as rejection as outcomes. Use `workflow::fatal` for permanent step failures. Record any required compensation as its own idempotent step.

## Waiting for decisions

- Use `unique` when only one active run may exist for a business operation. A completed run releases its key.
- Share a typed `Token<T>` between the workflow and the code that resumes it. Use an operation ID that identifies the intended attempt. Include a run ID when an old response could otherwise decide a newer run.
- Reserve the token at start with `claim` if a callback can arrive before `wait_for`. Handle an unmatched resume explicitly. Set a timeout and define the business outcome when a decision can expire.
- Authorize human decisions and verify [incoming webhooks](integrations.md) before calling `workflow::resume`. A token only identifies the wait.
- For example, `kyc.verify_identity` creates an applicant, requests documents and waits for a decision. It calls the approval, rejection or expiry action, then notifies the user.

## Running workflows

- Before enabling the first database-backed workflow, add one root migration with `laravel::workflow::tables!()`. Run a worker on a queue that supports delayed jobs. Reserve the memory store for tests.
- Schedule `workflow:recover` and `workflow:prune` in `src/console/` with retention appropriate to the application. Minimize stored inputs, outputs and attributes. Purging a failed run prevents retry.
- Inspect the run with `cargo laravel workflow:list` and `cargo laravel workflow:show <id>` before choosing `workflow:retry` or `workflow:cancel`. Check external effects before retrying.
- Cover the workflow's actual decisions and recovery paths as described in [tests.md](tests.md).

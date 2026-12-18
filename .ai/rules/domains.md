# Domains

A domain owns its tables, business rules and changes of state. It never depends on HTTP, Inertia or panels.

- Use the `accounts` domain as a starting point. Keep each model, policy and factory together in `models/`. Re-export them from the domain module.
- Add folders only when they are used. Put a read in `queries/` once multiple callers need it.
- A domain can call another domain's public actions and queries. It never writes directly to another domain's tables.

## Actions

- One public async function per action. Use the same verb and noun for the file and function, as in `update_profile.rs`.
- Pass the actor and data explicitly. Group three or more input fields in a struct in `data.rs`.
- Use a database transaction when multiple writes must succeed together. Return the changed model or `()`. Use typed errors for business refusals.
- A single write with one caller and no business rules can stay in a handler.
- Enforce constraints at the database level where possible. Keep the SQLite migrations portable to PostgreSQL.

## Authorization

- Define permissions in a `#[policy]` block beside the model. Put helpers in a separate impl.
- Use `UserPolicy::access_admin` for administrator access. Registration and profile input must never grant privileges.
- Use the database-and-models skill for model, query and migration APIs.

# Panels (`crates/panels/panel-*`), Rust side

A panel owns routes, handlers, requests, page-specific queries, page data and React code. Call the [domain](domains.md) through its public API. See [panels-js.md](panels-js.md) for React conventions.

## Structure

Group features by purpose.

```text
crates/panels/panel-admin/
├── Cargo.toml
├── src/
│   ├── lib.rs                      PanelAdminServiceProvider
│   ├── routes/
│   │   ├── mod.rs                  prefix, middleware, one line for each feature
│   │   └── setup/users.rs
│   ├── features/
│   │   ├── home/
│   │   └── setup/users/
│   │       ├── mod.rs
│   │       ├── handlers/
│   │       │   ├── users.rs
│   │       │   └── user_impersonations.rs
│   │       ├── requests.rs         input of each endpoint
│   │       ├── queries.rs          reads that only this panel shows
│   │       └── data.rs             props of the pages
│   └── shared/middleware/
├── resources/
│   ├── views/app.html              root view of this panel
│   └── js/
│       ├── app.tsx
│       ├── features/setup/users/{pages,components,hooks}/
│       └── components/ hooks/ layouts/ lib/
└── tests/setup_users.rs
```

- A feature lives in `src/features/<group>/<feature>/`. Only the Home of a panel, the public `landing` of `panel-app` and the `error` page have no group.
- The same group and feature names are used in `src/features/`, `src/routes/`, `resources/js/features/` and `tests/`. Rust uses `snake_case` and the front end uses `kebab-case`.
- `requests.rs`, `queries.rs` and `data.rs` start as files. Make one a folder when it is hard to read, not at a line count.
- A part of a feature with its own queries or data is a sub-feature with the same structure: `features/setup/users/sessions/`.
- Code that two features of one panel use goes in `src/shared/`. A feature never imports the internals of another feature.
- When you plan a feature, suggest its group and say why. When no group fits, ask before you create one.

### Groups

Use `account` for authentication and personal settings. Use `setup` for administrative configuration such as [feature flags](feature-flags.md). Use `products` for the Academy and the Conf, which keep their own sessions and check them in the handler. Use `developers` for applications that sign in with He4rt ID. Give new features a group that describes the purpose shared by their routes and pages.

## Handlers

- A module is a resource, and its public functions are only `index`, `create`, `store`, `show`, `edit`, `update` and `destroy`.
- Model additional operations as resources. A sign-in creates a session. A sign-out destroys it.
- A handler takes its input, calls one action or one query, and returns a response. A multi-step `if` on business data is an action.
- A handler never validates by hand. It can turn a refusal of an action into a toast or, with `invalid!`, into a field error.
- Take models as arguments. For a child of a parent (`/users/{user}/posts/{post}`), call `scope_bindings()` on the route, so a child of another parent is a 404.
- After a write, return a redirect. Link by handler (`redirect!(index)`, `route!(users::show, &user)`), never by a string.
- A visit that goes to the other panel returns `inertia::location(..)`. The other bundle cannot render the page.

## Authorization

| Endpoint | Where the check is |
| --- | --- |
| `store`, `update`, `destroy` | `#[validate(authorize(..))]` on the request (`.ai/rules/validation.md`) |
| `index`, `create`, `show`, `edit` | `actor.authorize(Policy::ability, ..).await?`, first line of the handler |

- These are the only two places. No role checks, no `abort!(403)`, and no check in a query.
- A `can` prop calls the same ability with `actor.can(..)`, only to show or hide UI. A hidden button protects nothing.
- The limits of the whole panel (logged in, admin only) are middleware of the group in `routes/mod.rs`.
- In `panel-app`, put signed-in routes in the `/app` group with `Authenticate`. Keep guest authentication pages in the `RedirectIfAuthenticated` group outside `/app`. The landing page is open to both.
- Keep all `panel-admin` routes behind both `Authenticate` and `require_admin`.

## Pages and data

- A page receives a struct from `data.rs`, never a model. A model sends every column that is not `#[serde(skip)]`.
- Use `#[serde(rename_all = "camelCase")]`. Send dates as ISO 8601 strings, and an enum as its value and its label.
- Nothing generates TypeScript from Rust. When you change a struct in `data.rs`, change the type in the feature's `types.ts` in the same commit.
- A page name is `<feature>/<page>`, without the group: `users/index` is `features/setup/users/pages/index.tsx`. When two features of a panel have the same name, rename one.

## Provider and routes

- `lib.rs` registers the view namespace, the routes and `app.discover(env!("CARGO_CRATE_NAME"))`. Nothing else.
- Each panel has its own `HandleInertiaRequests`, on its route group. `root_view` returns `page.view("panel-admin::app")`, and the view loads only that panel's entry. `error_page` returns `error/index`.
- `panel-app` owns the fallback route, so it renders the 404 of every unknown URL, also under `/admin`.
- Shared props are small: the application name, session state and feedback. Every response carries them.
- `routes/<group>/<feature>.rs` registers one feature. Import the handler module and use `resource!(users::{index, show})`. A path with a parent, such as `resource!(setup::users)`, makes the parent part of the URL.

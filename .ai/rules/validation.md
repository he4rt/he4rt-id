# Requests and Validation

A request is the struct of one endpoint's input. It answers two questions in order: can this actor do it, and is the input valid?

| Part | Answers | Failure |
| --- | --- | --- |
| `#[validate(authorize(..))]` on the struct | Can this actor touch the record in the URL? | 403 or 404 |
| `#[validate(..)]` on the fields | Is the input valid? | back with field errors, or 422 |

## Requests

- One struct for each endpoint. Never share one between endpoints: when two have the same rules, repeat them.
- Name it after what it does: `store` is `CreateUser`, `update` is `UpdateUser`, `destroy` is `DeleteUser`, and the query string of `index` is `ListUsers`.
- A body is `#[laravel::input]` with `Valid<T>`, as the last argument. A query string is `#[laravel::query]` with `Query<T>`. Never use the Axum extractors of the same names.
- A `store`, `update` or `destroy` always has a request, also when it has no fields. An empty struct still runs the authorization:

```rust
#[laravel::input]
#[validate(authorize(UserPolicy::delete, route))]
pub struct DeleteUser {}
```

- Use `#[validate(authorize(Policy::ability, route))]`. `#[validate(authenticated)]` is only for what any logged-in user can do to their own data, and `#[validate(anyone)]` only for guest pages. Do not choose one of them to make the code compile.
- A check on the record in the URL is authorization. A check on an id or a value in the body (a role the actor can grant, a unique email) is validation.
- A filter of a list is `Option<T>` or has `#[default]`, so an old bookmark still opens the page.
- Use `Sometimes<T>` only when the form sends just what changed.

## From the request to the action

- Pass one or two values directly from the handler.
- Group three or more fields in a struct in the domain's `data` module. Implement `From<Request>` for it in the panel, below the request. Pass `input.into()` to the action. The domain never imports the request.
- A model from the URL stays a separate argument of the action.

```rust
impl From<CreateUser> for NewMember {
    fn from(input: CreateUser) -> Self {
        Self { name: input.name, email: input.email, password: input.password }
    }
}

pub async fn store(Valid(input): Valid<CreateUser>) -> laravel::Result<Redirect> {
    let user = actions::add_member(input.into()).await?;

    Ok(redirect!(show, &user))
}
```

- Use `#[laravel::input(fills = Model)]` only when the handler writes the model itself, without an action.

## Rules

- Use the built-in rules first. Do not add a rule for what the type already checks.
- Put `bail` and the cheap rules before a rule that reads the database: `bail, required, email, unique(User::email)`.
- A custom rule implements `ValidationRule`. Reusable business checks belong in `crates/domains/<domain>/src/rules/`. Keep checks on input format beside the request.
- A check that needs two fields or the result of the write goes in the action. The handler shows it on a field with `invalid!`.

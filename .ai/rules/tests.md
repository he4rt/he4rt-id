# Tests

| What | Where |
| --- | --- |
| An endpoint of a panel | `crates/panel-<panel>/tests/<group>_<feature>.rs` |
| An action, a query, a policy or a job | `tests/<domain>.rs` |

- `cargo test` runs everything. `cargo test -p panel-admin` runs one panel.
- A panel test builds the app with its own provider. `app::testing` has the domain only:

```rust
fn create() -> Application {
    app::testing::configure()
        .with_providers(|providers| {
            providers.add(panel_admin::PanelAdminServiceProvider);
        })
        .create()
}

#[laravel::test(app = create)]
async fn an_admin_adds_a_user(app: Application) -> laravel::Result<()> {
    // ...
}
```

- When a panel has more than one test file, put `create` in `tests/common/mod.rs`.
- For each endpoint, test the guest, the actor without permission, attempts to change another account, the invalid input and the success.
- Test a business rule on the action. In the panel, test only that the endpoint calls it and shows the result.
- `assert_inertia().component("users/index")` does not check that the page file exists in a panel. Never create `resources/js/pages`: the assertion would look for every page there and fail. Open the page in a browser before you call it done.
- Assert the props that the page reads, and `missing(..)` for what must not leave the server, such as `user.phone`.
- Never copy real messages, names or phone numbers into a test or a factory. Invent them.
- The rest is in the `testing-laravel-rust-apps` skill.

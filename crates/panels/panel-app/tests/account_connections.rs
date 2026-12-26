#[path = "common/identity.rs"]
mod common;

use accounts::User;
use identity::{Client, Grant};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test(app = common::create)]
async fn the_directory_distinguishes_apps_and_keeps_every_connection_searchable(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    for number in 1..=88 {
        let client_id = format!("clube-{number}");
        create!(Client {
            client_id: &client_id,
            owner: format!("owner-{number}"),
            project: "Clube",
            name: "Clube",
            callback: format!("https://clube.example/callback/{number}"),
            environment: if number == 1 { "sandbox" } else { "production" },
            status: "active"
        })
        .await?;
        create!(Grant {
            account: user.id,
            client_id,
            generation: laravel::str::uuid().to_string()
        })
        .await?;
    }
    let login = common::sign_in(&app, &user).await;
    let response = app.get("/app").with_cookies_from(&login).await;
    let page = response.assert_inertia();
    page.component("connections/index")
        .has_count("grants", 88)
        .missing("grants.0.owner")
        .missing("grants.0.secretHash");
    let grants = page.prop("grants").unwrap().as_array().unwrap();
    for client in Client::query().get().await? {
        let grant = grants.iter().find(|row| row["clientId"] == client.client_id).unwrap();
        assert_eq!(grant["id"], client.id);
        assert_eq!(grant["sandbox"], client.is_sandbox());
    }
    Ok(())
}

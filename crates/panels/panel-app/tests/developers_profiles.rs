#[path = "common/identity.rs"]
mod common;

use accounts::User;
use identity::{Client, Decision, Grant, actions};
use laravel::model::create;
use laravel::testing::prelude::*;

const DIRECTORY: &str = "/app/developers";

#[laravel::test(app = common::create)]
async fn only_active_apps_with_explicit_publication_have_a_public_page(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let login = common::sign_in(&app, &owner).await;
    app.post(DIRECTORY)
        .with_cookies_from(&login)
        .json(json!({
            "name": "Clube", "environment": "production", "callback": "https://clube.example/retorno",
            "description": "Leituras da comunidade", "repository_url": "https://git.example/grupo/clube",
            "landing_url": "https://clube.example", "published": true
        }))
        .await
        .assert_redirect();
    let client = Client::query().first_or_fail().await?;
    let path = format!("/apps/{}", client.client_id);
    app.get(&path).await.assert_not_found();
    assert!(actions::review_client(&admin, &client, Decision::Approve).await?);
    app.get(&path)
        .await
        .assert_inertia()
        .component("applications/public")
        .equals("appName", "Clube")
        .equals("sandbox", false)
        .equals("profile.description", "Leituras da comunidade")
        .equals("profile.repositoryUrl", "https://git.example/grupo/clube")
        .equals("profile.landingUrl", "https://clube.example")
        .missing("profile.callback")
        .missing("profile.owner")
        .missing("profile.secretHash")
        .missing("account")
        .missing("application")
        .missing("credentials");
    assert!(actions::disable_client(&owner, &client).await?);
    app.get(&path).await.assert_not_found();
    Ok(())
}

#[laravel::test(app = common::create)]
async fn a_site_alone_can_be_shared_with_members_without_publishing(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let login = common::sign_in(&app, &owner).await;
    app.post(DIRECTORY)
        .with_cookies_from(&login)
        .json(json!({
            "name": "Clube", "environment": "production", "callback": "https://clube.example/retorno",
            "landing_url": "https://clube.example"
        }))
        .await
        .assert_redirect();
    let client = Client::query().first_or_fail().await?;
    assert!(actions::review_client(&admin, &client, Decision::Approve).await?);
    app.get(format!("/apps/{}", client.client_id)).await.assert_not_found();
    create!(Grant {
        account: member.id,
        client_id: &client.client_id,
        generation: laravel::str::uuid().to_string()
    })
    .await?;
    let login = common::sign_in(&app, &member).await;
    app.get("/app")
        .with_cookies_from(&login)
        .await
        .assert_inertia()
        .equals("grants.0.profile.landingUrl", "https://clube.example")
        .equals("grants.0.profile.repositoryUrl", None::<String>)
        .equals("grants.0.published", false);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn only_the_owner_can_edit_publish_and_withdraw_the_profile(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let other = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let login = common::sign_in(&app, &owner).await;
    app.post(DIRECTORY)
        .with_cookies_from(&login)
        .json(json!({"name":"Clube","environment":"production","callback":"https://clube.example/retorno"}))
        .await
        .assert_redirect();
    let client = Client::query().first_or_fail().await?;
    let profile = format!("{DIRECTORY}/{}/profile", client.id);
    let public = format!("/apps/{}", client.client_id);
    let details = format!("{DIRECTORY}/{}", client.id);
    assert!(!client.published);
    assert!(actions::review_client(&admin, &client, Decision::Approve).await?);
    app.put(&profile).await.assert_redirect_to("/login");
    let stranger = common::sign_in(&app, &other).await;
    let changes = json!({"description":"Olá", "published":true,"callback":"https://outro.example/callback"});
    app.put(&profile)
        .with_cookies_from(&stranger)
        .json(changes.clone())
        .await
        .assert_forbidden();
    app.put(&profile)
        .with_cookies_from(&login)
        .json(json!({"published":true}))
        .await
        .assert_invalid(&["description"]);
    app.put(&profile)
        .with_cookies_from(&login)
        .json(json!({"landing_url":"https://user:secret@site.example/"}))
        .await
        .assert_invalid(&["landing_url"]);
    app.get(&public).await.assert_not_found();
    app.put(&profile)
        .with_cookies_from(&login)
        .json(changes)
        .await
        .assert_redirect_to(&details);
    app.get(&public)
        .await
        .assert_inertia()
        .equals("profile.description", "Olá");
    let saved = Client::find_or_fail(client.id).await?;
    assert_eq!(client.callback, saved.callback);
    assert_eq!(client.secret_hash, saved.secret_hash);
    app.put(&profile)
        .with_cookies_from(&login)
        .json(json!({"description":null}))
        .await
        .assert_redirect();
    app.get(&public).await.assert_not_found();
    let hidden = Client::find_or_fail(client.id).await?;
    assert!(hidden.description.is_none() && !hidden.published);
    assert!(actions::disable_client(&owner, &client).await?);
    app.put(&profile)
        .with_cookies_from(&login)
        .json(json!({"description":"Olá"}))
        .await
        .assert_not_found();
    Ok(())
}

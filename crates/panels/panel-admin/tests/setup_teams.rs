mod common;

use accounts::User;
use common::create;
use laravel::testing::prelude::*;
use serde_json::json;
use teams::Team;

const TEAMS: &str = "/admin/teams";

#[laravel::test(app = create)]
async fn even_the_owner_needs_admin_access_to_manage_teams_here(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let team = Team::factory().for_(Team::owner, &owner).create().await?;
    let path = format!("{TEAMS}/{}", team.id);
    let requests = || {
        [
            app.get(TEAMS),
            app.get("/admin/teams/create"),
            app.post(TEAMS),
            app.get(&path),
            app.patch(&path),
            app.delete(&path),
            app.post(format!("{path}/members")),
            app.delete(format!("{path}/members")),
            app.post(format!("{path}/ownership")),
        ]
    };
    for request in requests() {
        request.await.assert_unauthorized();
    }
    for request in requests() {
        request.acting_as(&owner).await.assert_forbidden();
    }
    app.assert_model_exists(&team).await;
    Ok(())
}

#[laravel::test(app = create)]
async fn an_admin_can_create_find_edit_and_delete_a_team_on_behalf_of_an_owner(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let owner = User::factory().create().await?;
    app.get("/admin/teams/create")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/create");

    let response = app
        .post(TEAMS)
        .acting_as(&admin)
        .form([
            ("name", "Pesquisa de campo"),
            ("slug", "pesquisa-campo"),
            ("color", "teal"),
            ("owner_email", &owner.email.to_uppercase()),
        ])
        .await;
    let team = Team::query()
        .filter(Team::slug.eq("pesquisa-campo"))
        .first_or_fail()
        .await?;
    let path = format!("{TEAMS}/{}", team.id);
    response.assert_redirect_to(&path);
    assert_eq!(team.owner_id, owner.id);

    Team::factory().create().await?;
    app.get(format!("{TEAMS}?search=pesquisa-campo"))
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/index")
        .equals("search", "pesquisa-campo")
        .equals("page", 1)
        .equals("pageSize", 15)
        .equals("total", 1)
        .has_count("teams", 1)
        .equals("teams.0.team.name", "Pesquisa de campo")
        .equals("teams.0.team.slug", "pesquisa-campo")
        .equals("teams.0.team.color", "teal")
        .equals("teams.0.ownerEmail", &owner.email)
        .equals("teams.0.memberCount", 1)
        .missing("teams.0.owner")
        .missing("teams.0.team.owner_id");

    app.patch(&path)
        .acting_as(&admin)
        .form([("name", "Pesquisa"), ("slug", "pesquisa"), ("color", "green")])
        .await
        .assert_redirect_to(&path);
    app.get(&path)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/show")
        .equals("team.id", team.id)
        .equals("team.name", "Pesquisa")
        .equals("team.slug", "pesquisa")
        .equals("team.color", "green")
        .equals("ownerId", owner.id)
        .has_count("members", 1)
        .contains("members", json!({"id":owner.id,"name":owner.name,"email":owner.email}))
        .missing("members.0.remember_token");

    app.delete(&path).acting_as(&admin).await.assert_redirect_to(TEAMS);
    app.assert_model_missing(&team).await;
    app.get(&path).acting_as(&admin).await.assert_not_found();
    Ok(())
}

#[laravel::test(app = create)]
async fn admin_edits_require_an_existing_owner_and_valid_team_details(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    app.post(TEAMS)
        .acting_as(&admin)
        .form([
            ("owner_email", "unknown@example.org"),
            ("name", "Produto"),
            ("slug", "produto"),
            ("color", "blue"),
        ])
        .await
        .assert_invalid(&["owner_email"]);
    app.assert_database_count("teams", 0).await;
    let team = Team::factory().create().await?;
    app.patch(format!("{TEAMS}/{}", team.id))
        .acting_as(&admin)
        .form([("name", "Produto"), ("slug", "abc--def"), ("color", "blue")])
        .await
        .assert_invalid(&["slug"]);
    assert_eq!(Team::find_or_fail(team.id).await?.slug, team.slug);
    Ok(())
}

#[laravel::test(app = create)]
async fn admins_can_transfer_ownership_only_to_members_and_remove_the_previous_owner(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let team = Team::factory().create().await?;
    let member = User::factory().create().await?;
    let path = format!("{TEAMS}/{}", team.id);
    let members = format!("{path}/members");
    let ownership = format!("{path}/ownership");

    app.post(&members)
        .acting_as(&admin)
        .form([("email", "missing@example.org")])
        .await
        .assert_invalid(&["email"]);
    app.delete(&members)
        .acting_as(&admin)
        .json(json!({"user_id":team.owner_id}))
        .await
        .assert_invalid(&["user_id"]);
    app.post(&ownership)
        .acting_as(&admin)
        .json(json!({"user_id":member.id}))
        .await
        .assert_invalid(&["user_id"]);

    app.post(&members)
        .acting_as(&admin)
        .form([("email", &member.email)])
        .await
        .assert_redirect_to(&path);
    app.post(&ownership)
        .acting_as(&admin)
        .json(json!({"user_id":member.id}))
        .await
        .assert_redirect_to(&path);
    app.get(&path)
        .acting_as(&admin)
        .await
        .assert_inertia()
        .equals("ownerId", member.id)
        .has_count("members", 2);
    app.delete(&members)
        .acting_as(&admin)
        .json(json!({"user_id":team.owner_id}))
        .await
        .assert_redirect_to(&path);
    app.get(&path)
        .acting_as(&admin)
        .await
        .assert_inertia()
        .has_count("members", 1)
        .equals("members.0.id", member.id);
    Ok(())
}

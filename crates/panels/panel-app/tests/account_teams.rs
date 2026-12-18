mod common;

use accounts::User;
use common::create;
use laravel::feature;
use laravel::testing::prelude::*;
use teams::{Actor, Team, actions, flags, queries};

const CREATE: &str = "/app/teams/create";
const TEAMS: &str = "/app/teams";
const DETAILS: [(&str, &str); 3] = [("name", "Estúdio"), ("slug", "estudio"), ("color", "teal")];

#[laravel::test(app = create)]
async fn guest_and_outside_accounts_cannot_access_team_routes(app: Application) -> laravel::Result<()> {
    let team = Team::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let path = format!("{TEAMS}/{}", team.id);
    let requests = || {
        [
            app.get(&path),
            app.put(&path),
            app.delete(&path),
            app.put(format!("{path}/current")),
            app.post(format!("{path}/members")),
            app.delete(format!("{path}/members")),
            app.post(format!("{path}/ownership")),
            app.delete(format!("{path}/membership")),
        ]
    };

    for request in requests().into_iter().chain([app.get(CREATE), app.post(TEAMS)]) {
        request.await.assert_redirect_to("/login");
    }
    feature::fake(flags::member_directory, true);
    for request in requests() {
        request
            .acting_as(&admin)
            .with_session(json!({"current_team_id": team.id}))
            .await
            .assert_not_found();
    }
    app.assert_model_exists(&team).await;
    assert!(queries::for_user(&admin).await?.is_empty());
    Ok(())
}

#[laravel::test(app = create)]
async fn creating_a_first_team_selects_it_and_unlocks_home(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let another = Team::factory().create().await?;
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    login.assert_redirect_to("/app");
    app.get("/app")
        .with_cookies_from(&login)
        .await
        .assert_redirect_to(CREATE);
    app.get(CREATE)
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/create")
        .has_count("account.teams", 0)
        .equals("account.currentTeam", None::<u64>);

    app.post(TEAMS)
        .with_cookies_from(&login)
        .form([("name", "Estúdio"), ("slug", &another.slug), ("color", "teal")])
        .await
        .assert_invalid(&["slug"]);
    app.post(TEAMS)
        .with_cookies_from(&login)
        .form([("name", "Estúdio"), ("slug", "estudio"), ("color", "red")])
        .await
        .assert_invalid(&["color"]);
    assert!(queries::for_user(&user).await?.is_empty());

    let created = app
        .post(TEAMS)
        .with_cookies_from(&login)
        .form([
            ("name", "Estúdio"),
            ("slug", "estudio"),
            ("color", "teal"),
            ("owner_id", &another.owner_id.to_string()),
        ])
        .await;
    let team = Team::query().filter(Team::slug.eq("estudio")).first_or_fail().await?;
    assert_eq!(team.owner_id, user.id);
    created
        .assert_redirect_to("/app")
        .assert_session_has("current_team_id", team.id);
    let public_team = json!({"id": team.id, "name": "Estúdio", "slug": "estudio", "color": "teal"});
    for path in ["/app", CREATE, "/app/account/profile", "/app/account/security"] {
        app.get(path)
            .with_cookies_from(&created)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("account.currentTeam", &public_team)
            .has_count("account.teams", 1)
            .contains("account.teams", &public_team);
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn switching_teams_is_per_session_and_removal_revokes_access(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let personal = Team::factory().for_(Team::owner, &user).create().await?;
    let owner = User::factory().create().await?;
    let shared = Team::factory().for_(Team::owner, &owner).create().await?;
    actions::add_member(Actor::Owner(&owner), &shared, &user.email).await?;
    let path = format!("{TEAMS}/{}", shared.id);
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    let switched = app.put(format!("{path}/current")).with_cookies_from(&login).await;
    switched
        .assert_redirect_to("/app")
        .assert_session_has("current_team_id", shared.id);
    app.get("/app")
        .with_cookies_from(&switched)
        .await
        .assert_inertia()
        .has_count("account.teams", 2)
        .equals("account.currentTeam.id", shared.id);
    app.get(&path)
        .with_cookies_from(&switched)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("team.id", shared.id)
        .equals("account.currentTeam.id", shared.id);
    app.get("/app")
        .acting_as(&user)
        .with_session(json!({"current_team_id": personal.id}))
        .await
        .assert_inertia()
        .equals("account.currentTeam.id", personal.id);

    app.delete(format!("{path}/membership"))
        .acting_as(&user)
        .with_session(json!({"current_team_id": personal.id}))
        .await
        .assert_not_found();

    actions::remove_member(Actor::Owner(&owner), &shared, user.id).await?;
    app.get(&path).with_cookies_from(&switched).await.assert_not_found();
    app.put(format!("{path}/current"))
        .with_cookies_from(&switched)
        .await
        .assert_not_found();
    app.get("/app")
        .with_cookies_from(&switched)
        .await
        .assert_ok()
        .assert_inertia()
        .has_count("account.teams", 1)
        .equals("account.currentTeam.id", personal.id)
        .equals("account.teams.0.id", personal.id);
    Ok(())
}

#[laravel::test(app = create)]
async fn stale_forms_cannot_change_a_previous_team_even_when_the_actor_owns_both(
    app: Application,
) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let first = Team::factory().for_(Team::owner, &owner).create().await?;
    let second = Team::factory().for_(Team::owner, &owner).create().await?;
    let member = User::factory().create().await?;
    let newcomer = User::factory().create().await?;
    actions::add_member(Actor::Owner(&owner), &first, &member.email).await?;
    let path = format!("{TEAMS}/{}", first.id);
    for request in [
        app.put(&path).form(DETAILS),
        app.post(format!("{path}/members")).form([("email", &newcomer.email)]),
        app.delete(format!("{path}/members"))
            .json(json!({"user_id": member.id})),
        app.post(format!("{path}/ownership"))
            .json(json!({"user_id": member.id})),
        app.delete(&path),
    ] {
        request
            .acting_as(&owner)
            .with_session(json!({"current_team_id": second.id}))
            .await
            .assert_not_found();
    }
    let current = Team::find_or_fail(first.id).await?;
    assert_eq!(current.name, first.name);
    assert_eq!(current.owner_id, owner.id);
    assert_eq!(queries::members(&current).await?.len(), 2);
    assert!(queries::for_user(&newcomer).await?.is_empty());
    Ok(())
}

#[laravel::test(app = create)]
async fn directory_visibility_does_not_grant_management_rights(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let team = Team::factory().for_(Team::owner, &owner).create().await?;
    let member = User::factory().create().await?;
    actions::add_member(Actor::Owner(&owner), &team, &member.email).await?;
    let path = format!("{TEAMS}/{}", team.id);

    feature::fake(flags::member_directory, false);
    app.get(&path)
        .acting_as(&member)
        .await
        .assert_ok()
        .assert_inertia()
        .component("teams/show")
        .equals("team.id", team.id)
        .equals("canManage", false)
        .equals("flags.memberDirectory", false)
        .has_count("members", 0);
    app.get(&path)
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("canManage", true)
        .has_count("members", 2)
        .contains(
            "members",
            json!({"id": owner.id, "name": owner.name, "email": owner.email, "owner": true}),
        );

    feature::fake(flags::member_directory, true);
    app.get(&path)
        .acting_as(&member)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("canManage", false)
        .equals("flags.memberDirectory", true)
        .has_count("members", 2)
        .contains(
            "members",
            json!({"id": member.id, "name": member.name, "email": member.email, "owner": false}),
        )
        .missing("members.0.password")
        .missing("team.owner_id");
    for request in [
        app.put(&path).form(DETAILS),
        app.delete(&path),
        app.post(format!("{path}/members")),
        app.delete(format!("{path}/members")),
        app.post(format!("{path}/ownership")),
    ] {
        request.acting_as(&member).await.assert_not_found();
    }

    app.delete(format!("{path}/membership"))
        .acting_as(&member)
        .await
        .assert_redirect_to("/app");
    app.get(&path).acting_as(&member).await.assert_not_found();
    app.get("/app").acting_as(&member).await.assert_redirect_to(CREATE);
    Ok(())
}

#[laravel::test(app = create)]
async fn owners_can_edit_manage_members_transfer_and_delete(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let team = Team::factory().for_(Team::owner, &owner).create().await?;
    let next = User::factory().create().await?;
    let path = format!("{TEAMS}/{}", team.id);
    let members = format!("{path}/members");
    let ownership = format!("{path}/ownership");

    app.put(&path)
        .acting_as(&owner)
        .form([("name", "Estúdio"), ("slug", "nao--vale"), ("color", "teal")])
        .await
        .assert_invalid(&["slug"]);
    app.put(&path)
        .acting_as(&owner)
        .form(DETAILS)
        .await
        .assert_redirect_to(&path);
    app.get(&path)
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("team.name", "Estúdio")
        .equals("team.slug", "estudio")
        .equals("team.color", "teal");
    app.post(&members)
        .acting_as(&owner)
        .form([("email", "missing@example.org")])
        .await
        .assert_invalid(&["email"]);
    app.delete(format!("{path}/membership"))
        .acting_as(&owner)
        .await
        .assert_invalid(&["user_id"]);
    app.delete(&members)
        .acting_as(&owner)
        .json(json!({"user_id": owner.id}))
        .await
        .assert_invalid(&["user_id"]);
    app.post(&ownership)
        .acting_as(&owner)
        .json(json!({"user_id": next.id}))
        .await
        .assert_invalid(&["user_id"]);

    app.post(&members)
        .acting_as(&owner)
        .form([("email", &next.email)])
        .await
        .assert_redirect_to(&path);
    app.post(&ownership)
        .acting_as(&owner)
        .json(json!({"user_id": next.id}))
        .await
        .assert_redirect_to(&path);
    assert_eq!(Team::find_or_fail(team.id).await?.owner_id, next.id);
    app.delete(&path).acting_as(&owner).await.assert_not_found();
    app.delete(&members)
        .acting_as(&next)
        .json(json!({"user_id": owner.id}))
        .await
        .assert_redirect_to(&path);
    app.get(&path).acting_as(&owner).await.assert_not_found();
    app.delete(&path).acting_as(&next).await.assert_redirect_to("/app");
    app.assert_model_missing(&team).await;
    app.get("/app").acting_as(&next).await.assert_redirect_to(CREATE);
    Ok(())
}

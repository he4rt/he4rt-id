use accounts::User;
use laravel::auth::Authorizable;
use laravel::feature::HasFeatures;
use laravel::testing::prelude::*;
use teams::{Actor, Team, TeamDetails, TeamPolicy, actions::*, flags, queries};

fn details(slug: &str) -> TeamDetails {
    TeamDetails {
        name: "  Clube das Artes  ".into(),
        slug: slug.into(),
        color: "violet".into(),
    }
}

fn database_app() -> Application {
    app::testing::configure()
        .with_envs([("FEATURE_STORE", "database")])
        .create()
}

#[laravel::test]
async fn creating_and_renaming_checks_identity_and_keeps_the_scope(_app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let team = create_team(&owner, details("artes-2")).await?;
    assert_eq!(team.owner_id, owner.id);
    assert_eq!(team.name, "Clube das Artes");
    assert_eq!(team.color, "violet");
    assert_eq!(team.feature_key().as_str(), format!("team|{}", team.id));
    assert_eq!(queries::members(&team).await?[0].id, owner.id);
    assert!(owner.can(TeamPolicy::manage, &team).await?);
    assert!(owner.can(TeamPolicy::view, &team).await?);

    let mut changes = details("cultura");
    changes.name = "Cultura".into();
    changes.color = "orange".into();
    let updated = update_team(Actor::Owner(&owner), &team, changes).await?;
    assert_eq!(updated.feature_key(), team.feature_key());
    assert_eq!(updated.name, "Cultura");
    assert_eq!(updated.slug, "cultura");
    assert_eq!(updated.color, "orange");
    assert_eq!(Team::find_or_fail(team.id).await?.name, "Cultura");
    Ok(())
}

#[laravel::test]
async fn invalid_and_duplicate_identifiers_do_not_change_teams(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    for invalid in [
        "",
        "a",
        "Clube",
        "es paço",
        "my_team",
        "-art",
        "art-",
        "art--2",
        &"a".repeat(64),
    ] {
        assert!(create_team(&owner, details(invalid)).await.is_err());
    }
    for invalid in [" ", "name\nname", &"é".repeat(81)] {
        let mut input = details("clube");
        input.name = invalid.into();
        assert!(create_team(&owner, input).await.is_err());
    }
    let mut input = details("clube");
    input.color = "chartreuse".into();
    assert!(create_team(&owner, input).await.is_err());
    app.assert_database_count("teams", 0).await;

    let second_owner = User::factory().create().await?;
    let team = create_team(&owner, details("clube")).await?;
    assert!(create_team(&second_owner, details("clube")).await.is_err());
    let _second = create_team(&second_owner, details("outro")).await?;
    assert!(
        update_team(Actor::Owner(&owner), &team, details("outro"))
            .await
            .is_err()
    );
    assert_eq!(Team::find_or_fail(team.id).await?.slug, "clube");
    app.assert_database_count("teams", 2).await;
    Ok(())
}

#[laravel::test]
async fn current_and_navigation_recheck_membership_after_removal(_app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let outsider = User::factory().admin().create().await?;
    let team = Team::factory().for_(Team::owner, &owner).create().await?;
    assert_eq!(team.owner_id, owner.id);
    assert!(queries::current(&member, Some(team.id)).await?.is_none());
    assert!(queries::current(&outsider, Some(team.id)).await?.is_none());
    assert!(!outsider.can(TeamPolicy::view, &team).await?);
    assert!(!outsider.can(TeamPolicy::manage, &team).await?);
    assert!(queries::for_user(&member).await?.is_empty());

    let personal = Team::factory().for_(Team::owner, &member).create().await?;
    add_member(Actor::Owner(&owner), &team, &member.email.to_uppercase()).await?;
    assert_eq!(queries::for_user(&member).await?.len(), 2);
    assert_eq!(queries::current(&member, Some(team.id)).await?.unwrap().id, team.id);
    assert!(member.can(TeamPolicy::view, &team).await?);
    assert!(!member.can(TeamPolicy::manage, &team).await?);
    assert_eq!(queries::members(&team).await?.len(), 2);

    remove_member(Actor::Owner(&owner), &team, member.id).await?;
    assert!(!member.can(TeamPolicy::view, &team).await?);
    assert_eq!(queries::for_user(&member).await?.len(), 1);
    assert_eq!(queries::current(&member, Some(team.id)).await?.unwrap().id, personal.id);
    assert_eq!(
        queries::current(&member, Some(u64::MAX)).await?.unwrap().id,
        personal.id
    );
    assert_eq!(queries::members(&personal).await?.len(), 1);
    Ok(())
}

#[laravel::test]
async fn membership_changes_are_limited_to_the_right_team_and_role(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let outsider = User::factory().create().await?;
    let team = create_team(&owner, details("artes")).await?;
    let other = create_team(&owner, details("musica")).await?;

    add_member(Actor::Owner(&owner), &team, &member.email).await?;
    assert!(add_member(Actor::Owner(&owner), &team, &member.email).await.is_err());
    assert!(add_member(Actor::Owner(&owner), &team, &owner.email).await.is_err());
    assert!(
        add_member(Actor::Owner(&owner), &team, "missing@example.test")
            .await
            .is_err()
    );
    assert!(add_member(Actor::Owner(&member), &team, &outsider.email).await.is_err());
    assert!(remove_member(Actor::Owner(&owner), &other, member.id).await.is_err());
    assert!(remove_member(Actor::Owner(&owner), &team, owner.id).await.is_err());
    assert!(leave_team(&owner, &team).await.is_err());
    assert!(leave_team(&outsider, &team).await.is_err());
    assert!(delete_team(Actor::Admin(&owner), &team).await.is_err());
    assert!(delete_team(Actor::Owner(&member), &team).await.is_err());
    assert!(
        update_team(Actor::Owner(&member), &team, details("escultura"))
            .await
            .is_err()
    );
    app.assert_database_count("team_user", 1).await;
    app.assert_database_count("teams", 2).await;

    leave_team(&member, &team).await?;
    assert!(queries::current(&member, None).await?.is_none());
    app.assert_database_count("team_user", 0).await;
    Ok(())
}

#[laravel::test]
async fn transfer_swaps_roles_and_stale_owner_requests_are_denied(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let outsider = User::factory().create().await?;
    let team = create_team(&owner, details("clube")).await?;
    add_member(Actor::Owner(&owner), &team, &member.email).await?;

    assert!(
        transfer_ownership(Actor::Owner(&owner), &team, outsider.id)
            .await
            .is_err()
    );
    assert!(
        transfer_ownership(Actor::Owner(&member), &team, member.id)
            .await
            .is_err()
    );
    assert!(transfer_ownership(Actor::Owner(&owner), &team, owner.id).await.is_err());
    let changed = transfer_ownership(Actor::Owner(&owner), &team, member.id).await?;
    assert_eq!(changed.owner_id, member.id);
    assert!(member.can(TeamPolicy::manage, &changed).await?);
    assert!(owner.can(TeamPolicy::view, &changed).await?);
    assert!(!owner.can(TeamPolicy::manage, &changed).await?);
    assert!(!owner.can(TeamPolicy::manage, &team).await?);
    assert!(delete_team(Actor::Owner(&owner), &team).await.is_err());
    assert!(add_member(Actor::Owner(&owner), &team, &outsider.email).await.is_err());
    assert!(remove_member(Actor::Owner(&owner), &team, member.id).await.is_err());
    assert_eq!(queries::members(&changed).await?.len(), 2);
    assert_eq!(
        queries::current(&owner, Some(team.id)).await?.unwrap().owner_id,
        member.id
    );
    app.assert_database_count("team_user", 1).await;
    leave_team(&owner, &changed).await?;
    assert!(!owner.can(TeamPolicy::view, &team).await?);
    let remaining = queries::members(&team).await?;
    assert_eq!(remaining.len(), 1);
    assert_eq!(remaining[0].id, member.id);
    assert!(queries::current(&owner, None).await?.is_none());
    Ok(())
}

#[laravel::test]
async fn global_admin_access_is_explicit_and_directory_search_is_paginated(_app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    assert!(create_team_for(&owner, &member.email, details("artes")).await.is_err());
    assert!(
        create_team_for(&admin, "missing@example.test", details("artes"))
            .await
            .is_err()
    );
    assert!(queries::directory(&owner, "", 1).await.is_err());
    let team = create_team_for(&admin, &owner.email, details("artes")).await?;
    assert_eq!(team.owner_id, owner.id);
    assert!(queries::for_user(&admin).await?.is_empty());
    assert!(add_member(Actor::Owner(&admin), &team, &member.email).await.is_err());
    add_member(Actor::Admin(&admin), &team, &member.email).await?;
    let updated = update_team(Actor::Admin(&admin), &team, details("artes-2026")).await?;
    let _others = Team::factory().for_(Team::owner, &member).count(15).create().await?;

    let page = queries::directory(&admin, "", 2).await?;
    assert_eq!(page.total(), 16);
    assert_eq!(page.items().len(), 1);
    for query in ["artes-2026", &owner.email, "Clube das Artes"] {
        let page = queries::directory(&admin, query, 1).await?;
        assert_eq!(page.total(), 1);
        let result = &page.items()[0];
        assert_eq!(result.team.id, team.id);
        assert_eq!(result.member_count, 2);
        assert_eq!(result.owner.email, owner.email);
    }
    assert_eq!(queries::directory(&admin, "%", 1).await?.total(), 0);
    transfer_ownership(Actor::Admin(&admin), &updated, member.id).await?;
    remove_member(Actor::Admin(&admin), &team, owner.id).await?;
    delete_team(Actor::Admin(&admin), &team).await?;
    assert!(Team::find(team.id).await?.is_none());
    Ok(())
}

#[laravel::test(app = database_app)]
async fn deletion_cleans_members_and_flags_without_affecting_other_teams(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let member = User::factory().create().await?;
    let other = create_team(&owner, details("brisa")).await?;
    let team = create_team(&owner, details("clube")).await?;
    add_member(Actor::Owner(&owner), &team, &member.email).await?;
    add_member(Actor::Owner(&owner), &other, &member.email).await?;
    team.features().activate(flags::member_directory).await?;
    assert!(team.features().active(flags::member_directory).await?);
    assert!(!other.features().active(flags::member_directory).await?);

    delete_team(Actor::Owner(&owner), &team).await?;
    app.assert_database_count("team_user", 1).await;
    app.assert_database_count("features", 1).await;
    assert_eq!(queries::current(&member, Some(team.id)).await?.unwrap().id, other.id);
    let recreated = create_team(&owner, details("clube")).await?;
    assert!(recreated.id > team.id);
    assert!(!recreated.features().active(flags::member_directory).await?);
    Ok(())
}

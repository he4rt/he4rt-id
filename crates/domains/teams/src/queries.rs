use accounts::{User, UserPolicy};
use laravel::auth::Authorizable;
use laravel::db::{self, Builder, col};
use laravel::pagination::Paginator;

use crate::{DirectoryEntry, Member, Team};

pub async fn for_user(user: &User) -> laravel::Result<Vec<Team>> {
    accessible(user).order_by(Team::name).order_by(Team::id).get().await
}

pub async fn current(user: &User, selected: Option<u64>) -> laravel::Result<Option<Team>> {
    let teams = accessible(user);
    if let Some(id) = selected.filter(|id| i64::try_from(*id).is_ok())
        && let Some(team) = teams.find(id).await?
    {
        return Ok(Some(team));
    }
    teams.order_by(Team::name).order_by(Team::id).first().await
}

pub(crate) fn accessible(user: &User) -> Builder<Team> {
    let joined = db::table("team_user")
        .select(["team_id"])
        .filter(col("user_id").eq(user.id));
    Team::query()
        .use_write_connection()
        .filter(Team::owner_id.eq(user.id) | Team::id.is_in(joined))
}

pub async fn members(team: &Team) -> laravel::Result<Vec<Member>> {
    let peers = db::table("team_user")
        .select(["user_id"])
        .filter(col("team_id").eq(team.id));
    let owner = Team::query().filter(Team::id.eq(team.id)).select_column(Team::owner_id);
    db::table("users")
        .use_write_connection()
        .select(["id", "name", "email"])
        .filter(User::id.is_in(owner) | User::id.is_in(peers))
        .order_by(User::name)
        .order_by(User::id)
        .get()
        .await
}

pub async fn directory(actor: &User, search: &str, page: u32) -> laravel::Result<Paginator<DirectoryEntry>> {
    actor.authorize(UserPolicy::access_admin, ()).await?;

    let mut teams = Team::query().with(Team::owner).with_count(Team::collaborators);
    let search = search.trim();
    if !search.is_empty() {
        let owners = User::query()
            .filter(User::email.contains(search))
            .select_column(User::id);
        teams = teams.filter(Team::name.contains(search) | Team::slug.contains(search) | Team::owner_id.is_in(owners));
    }
    Ok(teams
        .order_by(Team::name)
        .order_by(Team::id)
        .paginate(15)
        .page(Some(u64::from(page.max(1))))
        .await?
        .map(|team| DirectoryEntry {
            owner: Member::from(&*team.owner),
            member_count: 1 + team.collaborators.count(),
            team,
        }))
}

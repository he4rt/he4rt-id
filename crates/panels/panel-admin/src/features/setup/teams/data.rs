use laravel::pagination::Paginator;
use serde::Serialize;
use teams::{DirectoryEntry, Member, Team};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamData {
    id: u64,
    name: String,
    slug: String,
    color: String,
}

impl From<Team> for TeamData {
    fn from(team: Team) -> Self {
        Self {
            id: team.id,
            name: team.name,
            slug: team.slug,
            color: team.color,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TeamRow {
    team: TeamData,
    owner_email: String,
    member_count: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamDirectory {
    search: String,
    page: u64,
    page_size: u64,
    total: u64,
    teams: Vec<TeamRow>,
}

impl TeamDirectory {
    pub fn new(results: Paginator<DirectoryEntry>, search: String) -> Self {
        Self {
            search,
            page: results.current_page(),
            page_size: results.per_page(),
            total: results.total(),
            teams: results
                .into_items()
                .into_iter()
                .map(|entry| TeamRow {
                    team: entry.team.into(),
                    owner_email: entry.owner.email,
                    member_count: entry.member_count,
                })
                .collect(),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamPage {
    pub team: TeamData,
    pub owner_id: u64,
    pub members: Vec<Member>,
}

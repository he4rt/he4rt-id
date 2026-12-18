use serde::Serialize;

use crate::shared::data::{Account, TeamSummary};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamPage {
    pub account: Account,
    pub team: TeamSummary,
    pub members: Vec<Member>,
    pub can_manage: bool,
    pub flags: TeamFlags,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamFlags {
    pub member_directory: bool,
}

#[derive(Serialize)]
pub struct Member {
    #[serde(flatten)]
    pub member: teams::Member,
    pub owner: bool,
}

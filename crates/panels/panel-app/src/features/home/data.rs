use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardFlags {
    pub compact_dashboard: bool,
}

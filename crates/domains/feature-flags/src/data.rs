pub struct ChangeFlag {
    pub name: String,
    pub user_id: Option<u64>,
    pub team_id: Option<u64>,
    pub operation: String,
    pub value: Option<String>,
}

pub enum FlagTarget {
    Global,
    User(u64),
    Team(String),
}

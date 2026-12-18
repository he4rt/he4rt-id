mod handle_inertia_requests;

pub use handle_inertia_requests::HandleInertiaRequests;
mod team;
pub use team::{CURRENT_TEAM, require_team};

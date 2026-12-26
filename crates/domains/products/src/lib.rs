//! What the Academy and the Conf know about a member. The ID only sends them the subject.
pub mod actions;
mod models;
pub mod queries;

pub(crate) use models::Selection;
pub use models::{Member, Role};

use laravel::config::app::Environment;

pub const ACADEMY: &str = "academy";
/// Lessons in the Academy's track and talks in the Conf's schedule.
pub const ENTRIES: u8 = 3;

/// Members try the instructor role on their own only outside production.
pub fn demonstration() -> bool {
    matches!(laravel::config().app.env, Environment::Local | Environment::Testing)
}

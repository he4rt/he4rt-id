pub mod data;
pub mod head;
pub mod middleware;
pub mod two_factor;

/// Where the framework keeps the page that a guest first asked for.
pub const INTENDED: &str = "url.intended";

mod demote_local_admin;
mod local_admin;
mod promote_local_admin;
mod revoke_device;
mod revoke_sessions;
mod set_suspension;
mod update_profile;

pub use demote_local_admin::demote_local_admin;
pub use promote_local_admin::promote_local_admin;
pub use revoke_device::revoke_device;
pub use revoke_sessions::revoke_sessions;
pub use set_suspension::set_suspension;
pub use update_profile::update_profile;

pub mod actions;
pub mod flags;
pub mod identity;
mod models;
pub mod passkeys;
mod provider;
pub mod queries;
pub mod recovery_codes;
pub mod second_factor;

pub use models::{User, UserFactory, UserPolicy};
pub use provider::AccountsServiceProvider;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Factor {
    Authenticator,
    Passkey,
}

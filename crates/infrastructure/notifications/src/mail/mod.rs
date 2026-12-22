pub mod actions;
pub mod contracts;
mod data;
mod enums;
pub mod events;
pub mod jobs;
#[cfg(unix)]
pub(crate) mod local;
mod models;
pub mod queries;
pub mod templates;
mod transport;

pub use transport::TrackingTransport;

pub use data::{Attachment, Content, Envelope, IncomingEvent, TestMessage};
pub use enums::{Direction, Status};
pub use models::{MailAttachment, MailEvent, MailMessage};

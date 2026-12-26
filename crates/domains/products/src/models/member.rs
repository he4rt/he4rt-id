use laravel::model::model;
use laravel::prelude::Enum;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    Student,
    Instructor,
    Attendee,
}

#[model(table = "product_members")]
pub struct Member {
    pub id: u64,
    pub product: String,
    pub subject: String,
    pub role: Role,
}

/// A finished lesson or a saved talk.
#[model(table = "product_selections")]
pub struct Selection {
    pub id: u64,
    pub member_id: u64,
    pub entry: u8,
}

use laravel::prelude::Enum;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Direction {
    Inbound,
    Outbound,
}

// Order breaks ties between events with the same provider timestamp.
#[derive(Clone, Copy, Debug, Eq, PartialEq, Ord, PartialOrd, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    Unknown,
    Pending,
    Accepted,
    Scheduled,
    Sent,
    Delayed,
    Delivered,
    Opened,
    Clicked,
    Bounced,
    Failed,
    Suppressed,
    Complained,
    Received,
}

use serde::Deserialize;
use std::collections::BTreeMap;

#[derive(Deserialize)]
pub struct Email {
    pub id: String,
    pub from: String,
    pub to: Option<Vec<String>>,
    pub subject: Option<String>,
    pub cc: Option<Vec<String>>,
    pub bcc: Option<Vec<String>>,
    pub reply_to: Option<Vec<String>>,
    pub html: Option<String>,
    pub text: Option<String>,
    pub headers: Option<BTreeMap<String, String>>,
    pub attachments: Option<Vec<File>>,
    pub tags: Option<Vec<Tag>>,
    pub message_id: Option<String>,
    pub authentication: Option<BTreeMap<String, String>>,
}

#[derive(Deserialize)]
pub struct Tag {
    pub name: String,
    pub value: String,
}

#[derive(Deserialize)]
pub struct Files {
    pub data: Vec<File>,
    pub has_more: bool,
}

#[derive(Deserialize)]
pub struct File {
    pub id: String,
    pub filename: Option<String>,
    pub content_type: Option<String>,
    pub size: u64,
    pub content_id: Option<String>,
}

#[derive(Deserialize)]
pub struct Download {
    pub id: String,
    pub download_url: String,
}

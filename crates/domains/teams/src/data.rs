use accounts::User;
use laravel::validation::invalid;
use serde::Serialize;

use crate::Team;

pub const COLORS: [&str; 6] = ["blue", "violet", "rose", "orange", "green", "teal"];

pub enum Actor<'a> {
    Owner(&'a User),
    Admin(&'a User),
}

pub struct TeamDetails {
    pub name: String,
    pub slug: String,
    pub color: String,
}

impl TeamDetails {
    pub(crate) fn validate(mut self) -> laravel::Result<Self> {
        self.name = self.name.trim().to_string();
        if self.name.is_empty() || self.name.chars().count() > 80 || self.name.contains(char::is_control) {
            invalid!(name => "Informe um nome de até 80 caracteres.");
        }
        if !(2..=63).contains(&self.slug.len())
            || !self
                .slug
                .split('-')
                .all(|part| !part.is_empty() && part.bytes().all(|ch| ch.is_ascii_lowercase() || ch.is_ascii_digit()))
        {
            invalid!(slug => "Use de 2 a 63 caracteres com letras minúsculas, números e hífens entre palavras.");
        }
        if !COLORS.contains(&self.color.as_str()) {
            invalid!(color => "Escolha uma das cores disponíveis.");
        }
        Ok(self)
    }
}

#[derive(Serialize, laravel::db::FromRow)]
pub struct Member {
    pub id: u64,
    pub name: String,
    pub email: String,
}

impl From<&User> for Member {
    fn from(user: &User) -> Self {
        Self {
            id: user.id,
            name: user.name.clone(),
            email: user.email.clone(),
        }
    }
}

pub struct DirectoryEntry {
    pub team: Team,
    pub owner: Member,
    pub member_count: u64,
}

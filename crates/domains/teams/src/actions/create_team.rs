use accounts::User;
use laravel::model::create;

use crate::{Team, TeamDetails};

pub async fn create_team(owner: &User, details: TeamDetails) -> laravel::Result<Team> {
    let details = details.validate()?;
    super::unique_slug(
        create!(Team {
            owner,
            name: details.name,
            slug: details.slug,
            color: details.color,
        })
        .await,
    )
}

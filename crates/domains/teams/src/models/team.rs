use accounts::User;
use laravel::auth::{Access, policy};
use laravel::feature::{HasFeatures, ScopeKey};
use laravel::model::{BelongsTo, BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
pub struct Team {
    pub id: u64,
    pub owner_id: u64,
    pub name: String,
    pub slug: String,
    pub color: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub owner: BelongsTo<User>,
    #[belongs_to_many]
    pub collaborators: BelongsToMany<User>,
}

impl HasFeatures for Team {
    fn feature_key(&self) -> ScopeKey {
        ScopeKey::new("team", self.id)
    }
}

pub struct TeamPolicy;

#[policy]
impl TeamPolicy {
    pub async fn view(user: &User, team: &Team) -> laravel::Result<Access> {
        if crate::queries::accessible(user)
            .filter(Team::id.eq(team.id))
            .exists()
            .await?
        {
            return Ok(Access::allow());
        }
        Ok(Access::deny_as_not_found())
    }

    pub async fn manage(user: &User, team: &Team) -> laravel::Result<Access> {
        if Team::query()
            .use_write_connection()
            .filter(Team::id.eq(team.id) & Team::owner_id.eq(user.id))
            .exists()
            .await?
        {
            return Ok(Access::allow());
        }
        Ok(Access::deny_as_not_found())
    }
}

#[factory(Team)]
pub struct TeamFactory;

impl TeamFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Team> {
        create!(Team {
            owner: User::factory(),
            name: fake.company(),
            slug: fake.unique().slug(),
            color: "blue",
        })
    }
}

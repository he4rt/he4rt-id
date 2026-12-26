use laravel::auth::{Authenticatable, MustVerifyEmail, RememberToken, TwoFactorCredentials, policy};
use laravel::crypt::Encrypted;
use laravel::hash::PasswordHash;
use laravel::mail::Address;
use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
#[derive(Authenticatable, MustVerifyEmail)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    #[default]
    #[serde(skip)]
    pub is_admin: bool,
    #[serde(skip)]
    pub suspended_at: Option<i64>,
    #[default]
    #[serde(skip)]
    pub identity_version: i64,
    #[serde(skip)]
    pub avatar: Option<String>,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[serde(skip)]
    pub two_factor: Option<Encrypted<TwoFactorCredentials>>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl From<&User> for Address {
    fn from(user: &User) -> Self {
        Self::new(&user.email).with_name(&user.name)
    }
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub fn read_account(user: &User) -> bool {
        user.suspended_at.is_none() && user.token_can(crate::identity::ACCOUNT_READ)
    }

    pub fn access_admin(user: &User) -> bool {
        user.is_admin && user.suspended_at.is_none()
    }

    pub fn manage_suspension(actor: &User, target: &User) -> bool {
        actor.is_admin && actor.suspended_at.is_none() && !target.is_admin && actor.id != target.id
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
        })
    }

    pub fn admin(self) -> Self {
        self.state(|user, _| user.is_admin(true))
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}

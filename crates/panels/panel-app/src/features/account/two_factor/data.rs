use accounts::{User, passkeys, second_factor};
use laravel::session::Session;
use serde::Serialize;

use crate::shared::two_factor;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChallengePage {
    registration: bool,
    remember_days: u32,
    recent_password: bool,
    totp_enabled: bool,
    totp_enrolled: bool,
    can_enroll: bool,
}

impl ChallengePage {
    pub async fn resolve(user: &User, session: &Session) -> laravel::Result<Self> {
        Ok(Self {
            registration: !passkeys::enrolled(user.id).await?,
            remember_days: if two_factor::identity_mode() {
                0
            } else {
                two_factor::remember_days()
            },
            recent_password: two_factor::recent_password(user, session),
            totp_enabled: two_factor::totp_enabled().await?,
            totp_enrolled: second_factor::totp_enrolled(user.id).await?,
            can_enroll: two_factor::can_enroll(user, session).await?,
        })
    }
}

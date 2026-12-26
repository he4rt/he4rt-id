use crate::User;
use laravel::crypt;
use laravel::db::{self, col, values};
use totp_rs::{Algorithm, Secret, TOTP};

const PERIOD: u64 = 30;
const DIGITS: usize = 6;

pub async fn totp_id(user_id: u64) -> laravel::Result<Option<u64>> {
    db::table("authenticators")
        .filter(col("user_id").eq(user_id))
        .value("id")
        .await
}

pub async fn totp_enrolled(user_id: u64) -> laravel::Result<bool> {
    Ok(totp_id(user_id).await?.is_some()
        || User::query()
            .filter(User::id.eq(user_id) & User::two_factor.is_not_null())
            .exists()
            .await?)
}

fn authenticator(secret: Secret, email: &str) -> laravel::Result<TOTP> {
    let issuer = laravel::config().app.name.replace(':', " ");
    Ok(TOTP::new(
        Algorithm::SHA1,
        DIGITS,
        0,
        PERIOD,
        secret.to_bytes()?,
        Some(issuer),
        email.replace(':', " "),
    )?)
}

/// Returns a Base32 secret and its provisioning URI. Neither is persisted until verification.
pub fn setup(user: &User) -> laravel::Result<(String, String)> {
    let totp = authenticator(Secret::generate_secret(), &user.email)?;
    Ok((totp.get_secret_base32(), totp.get_url()))
}

fn matching_step(secret: &str, code: &str) -> laravel::Result<Option<u64>> {
    let totp = authenticator(Secret::Encoded(secret.to_owned()), "")?;
    let current = u64::try_from(laravel::now().timestamp().as_second())? / PERIOD;
    // Check each interval with zero library skew so we can consume the exact matching step.
    Ok((current.saturating_sub(1)..=current + 1)
        .rev()
        .find(|step| totp.check(code, step * PERIOD)))
}

/// Supply the server-held pending secret only for first enrollment.
pub async fn verify(user_id: u64, pending_secret: Option<&str>, code: &str) -> laravel::Result<bool> {
    if code.len() != DIGITS || !code.bytes().all(|digit| digit.is_ascii_digit()) {
        return Ok(false);
    }

    if let Some(secret) = pending_secret {
        let Some(step) = matching_step(secret, code)? else {
            return Ok(false);
        };
        let inserted = db::table("authenticators")
            .insert_or_ignore(values! {
                user_id: user_id,
                secret: crypt::encrypt((user_id, secret))?,
                last_used_step: step,
                created_at: laravel::now(),
            })
            .await?;
        return Ok(inserted == 1);
    }

    let saved: Option<(u64, String)> = db::table("authenticators")
        .select(["id", "secret"])
        .filter(col("user_id").eq(user_id))
        .first()
        .await?;
    let Some((id, encrypted)) = saved else {
        return Ok(false);
    };
    let (owner, secret): (u64, String) = crypt::decrypt(&encrypted)?;
    if owner != user_id {
        return Ok(false);
    }
    let Some(step) = matching_step(&secret, code)? else {
        return Ok(false);
    };
    let consumed = db::table("authenticators")
        .filter(col("id").eq(id) & col("user_id").eq(user_id) & col("last_used_step").lt(step))
        .update(values! { last_used_step: step })
        .await?;
    Ok(consumed == 1)
}

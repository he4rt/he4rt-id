//! Single-use codes that stand in for a lost second factor. Only their digests are stored.
use laravel::db::{self, col, values};
use sha2::{Digest, Sha256};

use crate::User;

const TOTAL: usize = 10;
const LENGTH: usize = 16;
/// Crockford's Base32 leaves out the letters that people misread. Each symbol carries five random bits.
const ALPHABET: &[u8; 32] = b"0123456789abcdefghjkmnpqrstvwxyz";

fn generate() -> String {
    let symbols = rand::random::<[u8; LENGTH]>().map(|byte| char::from(ALPHABET[usize::from(byte % 32)]));
    symbols
        .chunks(4)
        .map(|group| group.iter().collect::<String>())
        .collect::<Vec<_>>()
        .join("-")
}

fn digest(user_id: u64, code: &str) -> Vec<u8> {
    let code: String = code
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .map(|symbol| match symbol.to_ascii_lowercase() {
            'o' => '0',
            'i' | 'l' => '1',
            symbol => symbol,
        })
        .collect();
    Sha256::digest(format!("recovery:{user_id}:{code}")).to_vec()
}

pub async fn remaining(user_id: u64) -> laravel::Result<u64> {
    db::table("recovery_codes")
        .filter(col("user_id").eq(user_id))
        .count()
        .await
}

/// Replace every code of the account. This is the only time the new ones can be read.
pub async fn issue(user_id: u64) -> laravel::Result<Vec<String>> {
    let codes: Vec<String> = (0..TOTAL).map(|_| generate()).collect();
    db::transaction(async |_| {
        // Two requests at once must not leave two valid sets.
        db::table("users").lock_for_update().find::<User>(user_id).await?;
        clear(user_id).await?;
        for code in &codes {
            db::table("recovery_codes")
                .insert(values! {
                    user_id: user_id,
                    digest: digest(user_id, code),
                    created_at: laravel::now(),
                })
                .await?;
        }
        Ok(())
    })
    .await?;
    Ok(codes)
}

/// Spend a code. Of two concurrent attempts, only the one that deletes the row succeeds.
pub async fn redeem(user_id: u64, code: &str) -> laravel::Result<bool> {
    let spent = db::table("recovery_codes")
        .filter(col("user_id").eq(user_id) & col("digest").eq(digest(user_id, code)))
        .delete()
        .await?;
    Ok(spent == 1)
}

pub(crate) async fn clear(user_id: u64) -> laravel::Result<()> {
    db::table("recovery_codes")
        .filter(col("user_id").eq(user_id))
        .delete()
        .await?;
    Ok(())
}

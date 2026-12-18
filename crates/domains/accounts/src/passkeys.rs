use crate::User;
use laravel::db::{self, col, values};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use webauthn_rs::prelude::{
    Passkey, PasskeyAuthentication, PasskeyRegistration, PublicKeyCredential, Url, Uuid, Webauthn, WebauthnBuilder,
};

pub struct Challenge {
    pub registration: bool,
    pub options: Value,
    pub state: State,
}

/// Store only in the server session and consume once. Only `Challenge::options` goes to the browser.
#[derive(Serialize, Deserialize)]
pub struct State {
    user_id: u64,
    user_handle: Uuid,
    ceremony: Ceremony,
}

#[derive(Serialize, Deserialize)]
enum Ceremony {
    Registration(PasskeyRegistration),
    Authentication(PasskeyAuthentication, u64),
}

fn webauthn() -> laravel::Result<Webauthn> {
    let config = laravel::config();
    let origin = Url::parse(&config.app.url)?;
    let domain = origin
        .domain()
        .ok_or_else(|| laravel::Error::msg("Passkeys require an APP_URL with a domain name."))?;
    if origin.scheme() != "https" && !(origin.scheme() == "http" && domain == "localhost") {
        return Err(laravel::Error::msg("Passkeys require HTTPS or http://localhost."));
    }
    Ok(WebauthnBuilder::new(domain, &origin)?
        .rp_name(&config.app.name)
        .build()?)
}

/// An opaque enrollment identifier, stable across authenticator counter updates.
pub async fn credential_id(user_id: u64) -> laravel::Result<Option<String>> {
    db::table("passkeys")
        .filter(col("user_id").eq(user_id))
        .value("user_handle")
        .await
}

pub async fn enrolled(user_id: u64) -> laravel::Result<bool> {
    Ok(credential_id(user_id).await?.is_some())
}

pub async fn start(user: &User) -> laravel::Result<Challenge> {
    let webauthn = webauthn()?;
    let saved: Option<(String, String, u64)> = db::table("passkeys")
        .select(["user_handle", "credential", "revision"])
        .filter(col("user_id").eq(user.id))
        .first()
        .await?;

    let (user_handle, options, ceremony) = if let Some((handle, credential, revision)) = saved {
        let passkey: Passkey = serde_json::from_str(&credential)?;
        let (options, auth) = webauthn.start_passkey_authentication(&[passkey])?;
        (
            Uuid::parse_str(&handle)?,
            serde_json::to_value(options.public_key)?,
            Ceremony::Authentication(auth, revision),
        )
    } else {
        let handle = Uuid::new_v4();
        let (options, registration) = webauthn.start_passkey_registration(handle, &user.email, &user.name, None)?;
        (
            handle,
            serde_json::to_value(options.public_key)?,
            Ceremony::Registration(registration),
        )
    };

    Ok(Challenge {
        registration: matches!(ceremony, Ceremony::Registration(_)),
        options,
        state: State {
            user_id: user.id,
            user_handle,
            ceremony,
        },
    })
}

pub async fn finish(user: &User, state: State, credential: Value) -> laravel::Result<bool> {
    if state.user_id != user.id {
        return Ok(false);
    }

    let webauthn = webauthn()?;
    match state.ceremony {
        Ceremony::Registration(registration) => {
            let Ok(response) = serde_json::from_value(credential) else {
                return Ok(false);
            };
            let Ok(passkey) = webauthn.finish_passkey_registration(&response, &registration) else {
                return Ok(false);
            };
            // An overlapping enrollment must never replace an existing key.
            let inserted = db::table("passkeys")
                .insert_or_ignore(values! {
                    user_id: user.id,
                    user_handle: state.user_handle.to_string(),
                    credential_id: passkey.cred_id().clone(),
                    credential: serde_json::to_string(&passkey)?,
                    created_at: laravel::now(),
                })
                .await?;
            Ok(inserted == 1)
        }
        Ceremony::Authentication(auth, revision) => {
            let Ok(response) = serde_json::from_value::<PublicKeyCredential>(credential) else {
                return Ok(false);
            };
            if response
                .get_user_unique_id()
                .is_some_and(|id| id != state.user_handle.as_bytes())
            {
                return Ok(false);
            }
            let Ok(result) = webauthn.finish_passkey_authentication(&response, &auth) else {
                return Ok(false);
            };
            // Reject stale ceremonies even on synced passkeys with no signature counter.
            let current = db::table("passkeys").filter(
                col("user_id").eq(user.id)
                    & col("user_handle").eq(state.user_handle.to_string())
                    & col("revision").eq(revision),
            );
            let Some(saved) = current.value::<String>("credential").await? else {
                return Ok(false);
            };
            let mut passkey: Passkey = serde_json::from_str(&saved)?;
            if !result.user_verified() || passkey.update_credential(&result).is_none() {
                return Ok(false);
            }
            let updated = current
                .update(values! {
                    credential: serde_json::to_string(&passkey)?,
                    revision: revision + 1,
                })
                .await?;
            Ok(updated == 1)
        }
    }
}

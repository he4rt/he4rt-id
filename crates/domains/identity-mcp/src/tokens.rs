use accounts::User;
use laravel::{
    auth::Authorizable,
    db,
    model::{create, update},
};
use serde::Serialize;
use serde_json::{Value, json};

use crate::{
    hash,
    models::{Grant, RefreshToken},
    now,
    oauth::Fields,
    random, resource,
};

#[derive(Clone)]
pub struct Access {
    pub(crate) user: User,
    pub(crate) edit_apps: bool,
    pub(crate) revoke_connections: bool,
}

async fn owner(grant: &Grant) -> laravel::Result<Option<User>> {
    if grant.expires <= now() || grant.resource != resource() {
        return Ok(None);
    }
    User::query()
        .filter(
            User::id.eq(grant.user_id)
                & User::identity_version.eq(grant.identity_version)
                & User::suspended_at.is_null(),
        )
        .first()
        .await
}

pub async fn authenticate(token: &str) -> laravel::Result<Option<Access>> {
    let Some(grant) = Grant::query()
        .filter(Grant::access_hash.eq(hash(token)) & Grant::access_until.gt(now()))
        .first()
        .await?
    else {
        return Ok(None);
    };
    Ok(owner(&grant).await?.map(|user| Access {
        user,
        edit_apps: grant.edit_apps,
        revoke_connections: grant.revoke_connections,
    }))
}

pub async fn exchange(fields: &Fields) -> laravel::Result<Result<Value, &'static str>> {
    let get = |key: &str| fields.get(key).map(String::as_str).unwrap_or_default();
    if get("resource") != resource() {
        return Ok(Err("invalid_target"));
    }
    if fields.contains_key("client_secret") || get("client_id").is_empty() {
        return Ok(Err("invalid_client"));
    }
    if fields.contains_key("scope") && get("scope") != "mcp" {
        return Ok(Err("invalid_scope"));
    }
    let client_hash = hash(get("client_id"));
    let grant_type = get("grant_type");
    if !matches!(grant_type, "authorization_code" | "refresh_token") {
        return Ok(Err("unsupported_grant_type"));
    }
    db::transaction(async |_| {
        let grant = if grant_type == "authorization_code" {
            redeem_code(&client_hash, get("code"), get("redirect_uri"), get("code_verifier")).await?
        } else {
            redeem_refresh(&client_hash, get("refresh_token")).await?
        };
        let Some(grant) = grant else {
            return Ok(Err("invalid_grant"));
        };
        if owner(&grant).await?.is_none() {
            return Ok(Err("invalid_grant"));
        }
        issue(grant).await
    })
    .await
}

async fn redeem_code(client: &str, code: &str, callback: &str, verifier: &str) -> laravel::Result<Option<Grant>> {
    if !(43..=128).contains(&verifier.len())
        || !verifier
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"-._~".contains(&b))
    {
        return Ok(None);
    }
    Grant::query()
        .filter(
            Grant::code_hash.eq(hash(code))
                & Grant::client_hash.eq(client)
                & Grant::redirect_uri.eq(callback)
                & Grant::challenge.eq(hash(verifier))
                & Grant::access_hash.is_null(),
        )
        .lock_for_update()
        .first()
        .await
}

async fn redeem_refresh(client: &str, refresh: &str) -> laravel::Result<Option<Grant>> {
    let Some(token) = RefreshToken::query()
        .filter(RefreshToken::hash.eq(hash(refresh)))
        .first()
        .await?
    else {
        return Ok(None);
    };
    let Some(grant) = Grant::query()
        .filter(Grant::client_hash.eq(client) & Grant::id.eq(token.grant_id))
        .lock_for_update()
        .first()
        .await?
    else {
        return Ok(None);
    };
    let unused = RefreshToken::query().filter(RefreshToken::id.eq(token.id) & RefreshToken::spent.eq(false));
    if update!(unused { spent: true }).await? != 1 {
        // Reusing an old refresh token invalidates all credentials from that consent.
        Grant::query().filter(Grant::id.eq(grant.id)).delete().await?;
        return Ok(None);
    }
    Ok(Some(grant))
}

async fn issue(grant: Grant) -> laravel::Result<Result<Value, &'static str>> {
    let access = random();
    let refresh = random();
    let mut current = Grant::query().filter(Grant::id.eq(grant.id));
    let expires = if grant.access_hash.is_none() {
        current = current.filter(Grant::access_hash.is_null());
        now() + 30 * 86400
    } else {
        grant.expires
    };
    let lifetime = 3600.min(expires - now());
    if update!(current {
        access_hash: Some(hash(&access)),
        access_until: now() + lifetime,
        expires
    })
    .await?
        != 1
    {
        return Ok(Err("invalid_grant"));
    }
    create!(RefreshToken {
        grant_id: grant.id,
        hash: hash(&refresh),
        spent: false
    })
    .await?;
    Ok(Ok(json!({
        "access_token":access, "token_type":"Bearer", "expires_in":lifetime,
        "refresh_token":refresh, "scope":"mcp"
    })))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Connection {
    id: u64,
    agent: String,
    destination: String,
    edit_apps: bool,
    revoke_connections: bool,
}

pub async fn connected(user: &User) -> laravel::Result<Vec<Connection>> {
    user.authorize(identity::ClientPolicy::connections, ()).await?;
    let grants = Grant::query()
        .filter(
            Grant::user_id.eq(user.id)
                & Grant::identity_version.eq(user.identity_version)
                & Grant::expires.gt(now())
                & Grant::resource.eq(resource())
                & Grant::access_hash.is_not_null(),
        )
        .order_by(Grant::id.desc())
        .get()
        .await?;
    Ok(grants
        .into_iter()
        .map(|g| Connection {
            id: g.id,
            agent: g.agent,
            destination: g.redirect_uri,
            edit_apps: g.edit_apps,
            revoke_connections: g.revoke_connections,
        })
        .collect())
}

pub async fn revoke(user: &User, id: u64) -> laravel::Result<bool> {
    user.authorize(identity::ClientPolicy::connections, ()).await?;
    Ok(Grant::query()
        .filter(Grant::id.eq(id) & Grant::user_id.eq(user.id))
        .delete()
        .await?
        > 0)
}

pub async fn prune() -> laravel::Result<()> {
    Grant::query().filter(Grant::expires.le(now())).delete().await?;
    Ok(())
}

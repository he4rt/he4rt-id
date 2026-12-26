//! Authkestra storage over the application's database. Every call runs in the caller's transaction.
use async_trait::async_trait;
use authkestra_engine::oauth2::device::DeviceCodeSession;
use authkestra_engine::store::StoreError;
use authkestra_engine::store::traits::{AuthorizationCodeStore, DeviceCodeStore, RefreshTokenStore};
use authkestra_op::refresh::RefreshToken;
use authkestra_op::{AuthorizationCode, ClientRegistration, ClientStore, GrantType, OpStore, TokenEndpointAuthMethod};
use laravel::model::create;

use crate::{Code, Grant, digest, now};

pub(super) struct Binding {
    pub grant_id: u64,
    pub identity_version: i64,
    pub device: Option<String>,
}

pub(super) struct Store {
    client: ClientRegistration,
    /// The proof behind a code: written by `store_code`, read back by `consume_code`.
    pub binding: Option<Binding>,
}

impl Store {
    pub fn new(client_id: &str, secret_hash: Option<String>, callback: &str, binding: Option<Binding>) -> Self {
        #[allow(deprecated)] // `require_pkce` is still a mandatory field. The engine always requires PKCE.
        let client = ClientRegistration {
            client_id: client_id.into(),
            client_secret_hash: secret_hash,
            redirect_uris: vec![callback.into()],
            grant_types: vec![GrantType::AuthorizationCode],
            scopes: vec!["openid".into()],
            require_pkce: true,
            allowed_audiences: vec![super::config().userinfo_endpoint()],
            token_endpoint_auth_method: Some(TokenEndpointAuthMethod::ClientSecretBasic),
            jwks: None,
        };
        Self { client, binding }
    }

    pub fn verify_secret(&self, secret: &str) -> bool {
        self.client.verify_secret(secret)
    }
}

fn failure(error: laravel::Error) -> StoreError {
    StoreError::Internal(error.to_string())
}

/// Spend a code once. It is worthless when the account, the login or the grant has changed since it was issued.
pub(super) async fn take(code: &str) -> laravel::Result<Option<(AuthorizationCode, Grant, Binding)>> {
    let Some(row) = Code::query().filter(Code::hash.eq(digest(code))).first().await? else {
        return Ok(None);
    };
    let Some(grant) = Grant::find(row.grant_id).await? else {
        return Ok(None);
    };
    // The account's lock orders this exchange against withdrawal, suspension and global logout.
    let active = super::lock_account(grant.account, row.identity_version).await?;
    if Code::query().filter(Code::id.eq(row.id)).delete().await? != 1 {
        return Ok(None);
    }
    if !active || row.expires <= now() || !super::device_active(grant.account, row.device.as_deref()).await? {
        return Ok(None);
    }
    let mut issued: AuthorizationCode = serde_json::from_str(&row.payload)?;
    issued.code = code.into();
    let binding = Binding {
        grant_id: grant.id,
        identity_version: row.identity_version,
        device: row.device,
    };
    Ok(Some((issued, grant, binding)))
}

#[async_trait]
impl ClientStore for Store {
    async fn find_client(&mut self, client_id: &str) -> Result<Option<ClientRegistration>, StoreError> {
        Ok((self.client.client_id == client_id).then(|| self.client.clone()))
    }
}

#[async_trait]
impl AuthorizationCodeStore for Store {
    async fn store_code(&mut self, mut code: AuthorizationCode) -> Result<(), StoreError> {
        let binding = self.binding.as_ref().ok_or(StoreError::NotFound)?;
        let hash = digest(&std::mem::take(&mut code.code));
        let payload = serde_json::to_string(&code).map_err(|error| StoreError::Serialization(error.to_string()))?;
        create!(Code {
            hash,
            grant_id: binding.grant_id,
            payload,
            identity_version: binding.identity_version,
            device: binding.device.clone(),
            expires: now() + super::CODE_SECONDS
        })
        .await
        .map_err(failure)?;
        Ok(())
    }

    async fn consume_code(&mut self, code: &str) -> Result<Option<AuthorizationCode>, StoreError> {
        let Some((issued, _, binding)) = take(code).await.map_err(failure)? else {
            return Ok(None);
        };
        self.binding = Some(binding);
        Ok(Some(issued))
    }
}

// Refresh tokens and the device flow are not offered. Their stores never hold anything.
#[async_trait]
impl RefreshTokenStore for Store {
    async fn store_token(&mut self, _: RefreshToken) -> Result<(), StoreError> {
        Err(StoreError::NotFound)
    }
    async fn get_token(&mut self, _: &str) -> Result<Option<RefreshToken>, StoreError> {
        Ok(None)
    }
    async fn revoke_token(&mut self, _: &str) -> Result<(), StoreError> {
        Ok(())
    }
    async fn consume_token(&mut self, _: &str) -> Result<Option<RefreshToken>, StoreError> {
        Ok(None)
    }
}

#[async_trait]
impl DeviceCodeStore for Store {
    async fn store_device_code(&mut self, _: DeviceCodeSession) -> Result<(), StoreError> {
        Err(StoreError::NotFound)
    }
    async fn get_device_code(&mut self, _: &str) -> Result<Option<DeviceCodeSession>, StoreError> {
        Ok(None)
    }
    async fn get_by_user_code(&mut self, _: &str) -> Result<Option<DeviceCodeSession>, StoreError> {
        Ok(None)
    }
    async fn update_device_code(&mut self, _: DeviceCodeSession) -> Result<(), StoreError> {
        Err(StoreError::NotFound)
    }
    async fn delete_device_code(&mut self, _: &str) -> Result<(), StoreError> {
        Ok(())
    }
    async fn consume_device_code(&mut self, _: &str) -> Result<Option<DeviceCodeSession>, StoreError> {
        Ok(None)
    }
}

impl OpStore for Store {}

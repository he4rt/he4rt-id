use crate::{Client, ClientPolicy, Credentials};
use accounts::User;
use laravel::validation::invalid;
use laravel::{auth::Authorizable, db};

pub async fn rotate_secret(actor: &User, client: &Client) -> laravel::Result<Credentials> {
    actor.authorize(ClientPolicy::manage, client).await?;
    let (secret, hash) = super::new_secret()?;
    db::transaction(async |_| {
        let changed = Client::query()
            .filter(Client::id.eq(client.id) & Client::status.is_in(["active", "pending"]))
            .update()
            .secret_hash(Some(hash))
            .await?;
        if changed != 1 {
            invalid!(name => "A aplicação mudou. Atualize a página e tente novamente.");
        }
        super::withdraw_all(&client.client_id).await
    })
    .await?;
    Ok(Credentials {
        client_id: client.client_id.clone(),
        secret,
    })
}

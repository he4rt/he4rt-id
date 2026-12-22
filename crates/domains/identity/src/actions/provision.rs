use crate::{Client, Credentials};
use laravel::validation::invalid;

pub(super) async fn provision(client: &Client, from: &str, to: &str) -> laravel::Result<Credentials> {
    let secret = hex::encode(rand::random::<[u8; 32]>());
    crate::authorization::discard(&client.client_id).await?;
    let result = integration_he4rt::register(&client.client_id, &client.callback, &secret).await;
    let next = if result.is_ok() { to } else { "disabled" };
    let changed = Client::query()
        .filter(Client::id.eq(client.id) & Client::status.eq(from))
        .update()
        .status(next)
        .cleanup(result.is_err())
        .await?;
    if result.is_err() || changed != 1 {
        invalid!(name => "O emissor não confirmou a credencial. O cliente foi bloqueado para revisão.");
    }
    Ok(Credentials {
        client_id: client.client_id.clone(),
        secret,
    })
}

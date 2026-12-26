use super::data::{Directory, Entry, Grant};
use crate::shared::data::{Account, Product};
use accounts::User;
use identity::{Activity, Client};
use laravel::session::Session;
use laravel::time::Timestamp;
use std::collections::HashMap;

pub async fn directory(user: User, session: &Session) -> laravel::Result<Directory> {
    let grants = identity::queries::connections(&user).await?;
    let events = Activity::query()
        .filter(
            Activity::account.eq(user.id)
                & Activity::occurred_at.ge(laravel::now().timestamp().as_second() - 30 * 86400),
        )
        .order_by(Activity::occurred_at.desc())
        .order_by(Activity::id.desc())
        .limit(8)
        .get()
        .await?;
    let recent: Vec<_> = events
        .into_iter()
        .map(|e| (e.id as i64, e.client_id, e.action, e.occurred_at))
        .collect();
    // Name and destination of every application this page mentions.
    let mut clients: HashMap<String, (String, String)> = identity::products::all()
        .into_iter()
        .map(|product| (product.id.into(), (product.name.into(), product.callback)))
        .collect();
    let ids: Vec<_> = grants
        .iter()
        .map(|grant| &grant.client_id)
        .chain(recent.iter().map(|(_, id, _, _)| id))
        .filter(|id| !clients.contains_key(*id))
        .map(String::as_str)
        .collect();
    if !ids.is_empty() {
        for client in Client::query()
            .filter(Client::client_id.is_in(ids) & Client::status.eq("active"))
            .get()
            .await?
        {
            clients.insert(client.client_id, (client.name, client.callback));
        }
    }
    let mut activity = Vec::new();
    for (id, client_id, action, at) in recent {
        let name = clients
            .get(&client_id)
            .map_or("Aplicação", |(name, _)| name.as_str())
            .to_owned();
        activity.push(Entry {
            id,
            client_id,
            name,
            action,
            occurred_at: Timestamp::from_second(at)?,
        });
    }
    Ok(Directory {
        account: Account::from_user(user, session).await?,
        password_only: accounts::identity::password_only(),
        products: Product::all(),
        grants: grants
            .into_iter()
            .filter_map(|grant| {
                let (name, callback) = clients.get(&grant.client_id).cloned()?;
                Some(Grant {
                    generation: grant.generation,
                    client_id: grant.client_id,
                    name,
                    callback,
                })
            })
            .collect(),
        activity,
    })
}

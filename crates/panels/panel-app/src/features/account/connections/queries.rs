use super::data::{Directory, Entry, Grant, Product};
use crate::shared::data::Account;
use accounts::User;
use identity::{Activity, Client};
use laravel::session::Session;
use laravel::time::Timestamp;
use std::collections::HashMap;

pub async fn directory(user: User, session: &Session) -> laravel::Result<Directory> {
    let directory = identity::queries::connections(&user).await?;
    let events = Activity::query()
        .filter(
            Activity::account.eq(user.id)
                & Activity::occurred_at.ge(laravel::now().timestamp().as_second() - 30 * 86400),
        )
        .order_by(Activity::id.desc())
        .limit(8)
        .get()
        .await?;
    let current = events
        .into_iter()
        .map(|e| (e.id as i64, e.client_id, e.action, e.occurred_at));
    // Negative IDs keep older, imported events distinct from native activity.
    let history = directory
        .history
        .into_iter()
        .map(|e| (-e.id, e.client.unwrap_or_default(), e.action, e.at / 1000));
    let recent: Vec<_> = current.chain(history).take(8).collect();
    let mut products = Vec::new();
    let mut clients = HashMap::new();
    for product in directory.products {
        let description = match product.id.as_str() {
            "academy" => "Cursos e trilhas de estudo",
            "conf" => "Programação e palestras",
            "developers" => "Aplicações e credenciais",
            _ => "Serviço He4rt",
        };
        clients.insert(
            product.id.clone(),
            Grant {
                client_id: product.id.clone(),
                name: product.name.clone(),
                callback: product.callback,
            },
        );
        products.push(Product {
            client_id: product.id,
            name: product.name,
            origin: product.origin,
            description,
        });
    }
    let ids: Vec<_> = directory
        .grants
        .iter()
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
            clients.insert(
                client.client_id.clone(),
                Grant {
                    client_id: client.client_id,
                    name: client.name,
                    callback: client.callback,
                },
            );
        }
    }
    let mut activity = Vec::new();
    for (id, client_id, action, at) in recent {
        let name = clients
            .get(&client_id)
            .map_or("Aplicação", |client| client.name.as_str())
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
        products,
        grants: directory.grants.iter().filter_map(|id| clients.remove(id)).collect(),
        activity,
    })
}

use accounts::{User, UserPolicy};
use identity::{Activity, Client};
use identity_admin::IdentityAudit;
use laravel::auth::Authorizable;
use laravel::pagination::Paginator;
use laravel::time::{Timestamp, civil::Date};
use std::collections::HashMap;

use super::data::UNKNOWN_OPERATION;
use super::data::{
    Application, Change, Directory, Label, Member, OPERATIONS, OperationsPage, Publisher, Section, SignIn, SigningKey,
    Summary,
};
use super::requests::ListOperations;

pub async fn operations(actor: &User, input: ListOperations) -> laravel::Result<OperationsPage> {
    let search = input.q.trim();
    let page = Some(u64::from(input.page));
    let section = match input.section.as_deref() {
        Some("clients") => Section::Clients(clients(actor, &input, page).await?),
        Some("activity") => Section::Activity(activity(search, input.client, page).await?),
        Some("audit") => Section::Audit {
            directory: audit(&input, page).await?,
            operations: OPERATIONS
                .iter()
                .map(|&(value, label)| Label {
                    value: value.into(),
                    label,
                })
                .collect(),
        },
        Some("keys") => {
            let key = identity::queries::key_status().await?;
            Section::Keys(SigningKey {
                kid: key.kid,
                keys: key.keys,
            })
        }
        _ => Section::Accounts(members(actor, search, input.state.as_deref(), page).await?),
    };

    Ok(OperationsPage {
        operator: actor.name.clone(),
        section,
        summary: Summary {
            accounts: User::query().count().await?,
            suspended: User::query().filter(User::suspended_at.is_not_null()).count().await?,
            active: Client::query().filter(Client::status.eq("active")).count().await?,
            pending: Client::query().filter(Client::status.eq("pending")).count().await?,
        },
    })
}

fn directory<T, M>(page: &Paginator<M>, search: &str, state: &str) -> Directory<T> {
    Directory {
        filters: Default::default(),
        rows: Vec::with_capacity(page.items().len()),
        search: search.into(),
        state: state.into(),
        page: page.current_page(),
        page_size: page.per_page(),
        total: page.total(),
    }
}

fn numeric_id(search: &str) -> Option<u64> {
    search
        .strip_prefix('#')
        .unwrap_or(search)
        .parse::<u64>()
        .ok()
        .filter(|id| i64::try_from(*id).is_ok())
}

async fn members(
    actor: &User,
    search: &str,
    state: Option<&str>,
    page: Option<u64>,
) -> laravel::Result<Directory<Member>> {
    let mut query = User::query();
    let filter = if state == Some("suspended") {
        query = query.filter(User::suspended_at.is_not_null());
        "suspended"
    } else {
        "all"
    };
    if let Some(id) = numeric_id(search) {
        query = query.filter(User::id.eq(id));
    } else if !search.is_empty() {
        query = query.filter(User::name.contains(search) | User::email.contains(search));
    }
    let results = query.order_by(User::id.desc()).paginate(12).page(page).await?;
    let mut directory = directory(&results, search, filter);
    for user in results.into_items() {
        directory.rows.push(Member {
            id: user.id,
            can_suspend: actor.can(UserPolicy::manage_suspension, &user).await?,
            name: user.name,
            email: user.email,
            admin: user.is_admin,
            suspended: user.suspended_at.is_some(),
        });
    }
    Ok(directory)
}

async fn clients(actor: &User, input: &ListOperations, page: Option<u64>) -> laravel::Result<Directory<Application>> {
    let mut query = Client::query();
    // Keep links from the original review queue working.
    let (search, filter) = match (input.q.trim(), input.state.as_deref()) {
        ("pending", None) => ("", "pending"),
        (search, Some(value @ ("active" | "pending" | "disabled" | "rejected"))) => (search, value),
        (search, _) => (search, "all"),
    };
    if filter != "all" {
        query = query.filter(Client::status.eq(filter));
    }
    if let Some(publisher) = &input.publisher {
        let subject = match numeric_id(publisher) {
            Some(id) => identity::queries::subject(id).await?,
            None => None,
        };
        query = query.filter(Client::owner.is_in(subject));
    }
    if let Some(client) = &input.client {
        query = query.filter(Client::client_id.eq(client));
    }
    if !search.is_empty() {
        query = query.filter(
            Client::name.contains(search)
                | Client::client_id.eq(search)
                | Client::project.contains(search)
                | Client::owner.eq(search)
                | Client::callback.contains(search),
        );
    }
    let results = query.order_by(Client::id.desc()).paginate(8).page(page).await?;
    let mut directory = directory(&results, search, filter);
    directory.filters.publisher = input.publisher.clone();
    directory.filters.client = input.client.clone();
    if results.items().is_empty() {
        return Ok(directory);
    }

    let owners = results.items().iter().map(|client| client.owner.as_str()).collect();
    let ids = identity::queries::publisher_ids(actor, owners).await?;
    let publishers: HashMap<_, _> = User::query()
        .filter(User::id.is_in(ids.values().copied()))
        .get()
        .await?
        .into_iter()
        .map(|user| (user.id, user.name))
        .collect();
    for client in results.into_items() {
        let publisher = ids
            .get(&client.owner)
            .and_then(|&id| publishers.get(&id).map(|name| Publisher { id, name: name.clone() }));
        directory.rows.push(Application::new(client, publisher));
    }
    Ok(directory)
}

async fn activity(search: &str, client: Option<String>, page: Option<u64>) -> laravel::Result<Directory<SignIn>> {
    let mut query = Activity::query();
    if let Some(client) = &client {
        query = query.filter(Activity::client_id.eq(client));
    }
    if let Some(id) = numeric_id(search) {
        query = query.filter(Activity::account.eq(id));
    } else if !search.is_empty() {
        query = query.filter(Activity::action.contains(search) | Activity::client_id.contains(search));
    }
    let results = query
        .order_by(Activity::occurred_at.desc())
        .order_by(Activity::id.desc())
        .paginate(20)
        .page(page)
        .await?;
    let mut directory = directory(&results, search, "all");
    directory.filters.client = client;
    for event in results.into_items() {
        directory.rows.push(SignIn {
            id: event.id,
            account: event.account,
            client_id: event.client_id,
            action: event.action,
            at: Timestamp::from_second(event.occurred_at)?,
        });
    }
    Ok(directory)
}

async fn audit(input: &ListOperations, page: Option<u64>) -> laravel::Result<Directory<Change>> {
    let search = input.q.trim();
    let mut query = IdentityAudit::query();
    if !search.is_empty() {
        let term = search.to_lowercase();
        let codes = OPERATIONS
            .iter()
            .filter(|(_, label)| label.to_lowercase().contains(&term))
            .map(|&(code, _)| code);
        let mut condition = IdentityAudit::target.eq(search)
            | IdentityAudit::operation.contains(search)
            | IdentityAudit::operation.is_in(codes);
        if UNKNOWN_OPERATION.to_lowercase().contains(&term) {
            condition |= IdentityAudit::operation.is_not_in(OPERATIONS.iter().map(|&(code, _)| code));
        }
        if let Some(id) = numeric_id(search) {
            condition |= IdentityAudit::actor_id.eq(id) | IdentityAudit::target.eq(id.to_string());
        }
        query = query.filter(condition);
    }
    let operation = input.operation.as_deref().filter(|&code| code != "all");
    if let Some(code) = operation {
        query = query.filter(IdentityAudit::operation.eq(code));
    }
    if let Some(actor) = &input.actor {
        query = query.filter(IdentityAudit::actor_id.is_in(numeric_id(actor)));
    }
    if let Some(target) = &input.target {
        let value = numeric_id(target)
            .filter(|_| target.starts_with('#'))
            .map_or_else(|| target.clone(), |id| id.to_string());
        query = query.filter(IdentityAudit::target.eq(value));
    }
    if let Some(date) = input.from {
        query = query.filter(IdentityAudit::created_at.ge(midnight(date)?));
    }
    if let Some(date) = input.to.and_then(|date| date.tomorrow().ok()) {
        query = query.filter(IdentityAudit::created_at.lt(midnight(date)?));
    }
    let results = query
        .order_by(IdentityAudit::created_at.desc())
        .order_by(IdentityAudit::id.desc())
        .paginate(20)
        .page(page)
        .await?;
    let mut directory = directory(&results, search, "all");
    directory.filters.operation = operation.map(str::to_owned);
    directory.filters.actor = input.actor.clone();
    directory.filters.target = input.target.clone();
    directory.filters.from = input.from;
    directory.filters.to = input.to;
    directory
        .rows
        .extend(results.into_items().into_iter().map(Change::from));
    Ok(directory)
}

fn midnight(date: Date) -> laravel::Result<Timestamp> {
    Ok(date.at(0, 0, 0, 0).in_tz("America/Sao_Paulo")?.timestamp())
}

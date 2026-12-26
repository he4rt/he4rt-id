use accounts::{User, UserPolicy};
use identity::{Activity, Client};
use identity_admin::IdentityAudit;
use laravel::auth::Authorizable;
use laravel::pagination::Paginator;
use laravel::time::Timestamp;

use super::data::{Application, Change, Directory, Member, OperationsPage, Section, SignIn, SigningKey, Summary};
use super::requests::ListOperations;

pub async fn operations(actor: &User, input: ListOperations) -> laravel::Result<OperationsPage> {
    let search = input.q.trim();
    let page = Some(u64::from(input.page));
    let section = match input.section.as_deref() {
        Some("clients") => Section::Clients(clients(search, input.state.as_deref(), page).await?),
        Some("activity") => Section::Activity(activity(search, page).await?),
        Some("audit") => Section::Audit(audit(search, page).await?),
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
        rows: Vec::with_capacity(page.items().len()),
        search: search.into(),
        state: state.into(),
        page: page.current_page(),
        page_size: page.per_page(),
        total: page.total(),
    }
}

fn numeric_id(search: &str) -> Option<u64> {
    search.parse::<u64>().ok().filter(|id| i64::try_from(*id).is_ok())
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
    let accounts: Vec<u64> = results.items().iter().map(|user| user.id).collect();
    let subjects = identity::queries::subjects(&accounts).await?;
    let known: Vec<String> = subjects.values().cloned().collect();
    let instructors = products::queries::instructors(&known).await?;
    for user in results.into_items() {
        directory.rows.push(Member {
            id: user.id,
            can_suspend: actor.can(UserPolicy::manage_suspension, &user).await?,
            name: user.name,
            email: user.email,
            admin: user.is_admin,
            suspended: user.suspended_at.is_some(),
            instructor: subjects
                .get(&user.id)
                .is_some_and(|subject| instructors.contains(subject)),
        });
    }
    Ok(directory)
}

async fn clients(search: &str, state: Option<&str>, page: Option<u64>) -> laravel::Result<Directory<Application>> {
    let mut query = Client::query();
    // Keep links from the original review queue working.
    let (search, filter) = match (search, state) {
        ("pending", None) => ("", "pending"),
        (_, Some(value @ ("active" | "pending" | "disabled" | "rejected"))) => (search, value),
        _ => (search, "all"),
    };
    if filter != "all" {
        query = query.filter(Client::status.eq(filter));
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
    directory
        .rows
        .extend(results.into_items().into_iter().map(Application::from));
    Ok(directory)
}

async fn activity(search: &str, page: Option<u64>) -> laravel::Result<Directory<SignIn>> {
    let mut query = Activity::query();
    if let Some(id) = numeric_id(search) {
        query = query.filter(Activity::account.eq(id));
    } else if !search.is_empty() {
        query = query.filter(Activity::action.contains(search) | Activity::client_id.contains(search));
    }
    let results = query.order_by(Activity::id.desc()).paginate(20).page(page).await?;
    let mut directory = directory(&results, search, "all");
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

async fn audit(search: &str, page: Option<u64>) -> laravel::Result<Directory<Change>> {
    let mut query = IdentityAudit::query();
    if !search.is_empty() {
        let mut condition = IdentityAudit::target.eq(search) | IdentityAudit::operation.contains(search);
        if let Some(id) = numeric_id(search) {
            condition |= IdentityAudit::actor_id.eq(id);
        }
        query = query.filter(condition);
    }
    let results = query.order_by(IdentityAudit::id.desc()).paginate(20).page(page).await?;
    let mut directory = directory(&results, search, "all");
    directory
        .rows
        .extend(results.into_items().into_iter().map(Change::from));
    Ok(directory)
}

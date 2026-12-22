//! Private adapter for the local OIDC process. No session or browser routes.
use identity::{Activity, Client, actions, queries};
use laravel::http::{Next, middleware};
use laravel::prelude::*;
use serde_json::{Value, json};

pub fn routes(route: &mut Router) {
    route.prefix("/internal/identity").middleware(gateway).group(|route| {
        route.post("/clients", import_client);
        route.post("/lookup", lookup);
        route.post("/reconcile", reconcile);
        route.post("/pending", pending);
        route.post("/approval", approve);
        route.post("/activity", record);
        route.post("/recent", recent);
    });
}

#[middleware]
async fn gateway(request: Request, next: Next) -> laravel::Result<Response> {
    if !accounts::identity::enabled() || !integration_he4rt::accepts(request.bearer_token().unwrap_or_default()) {
        laravel::abort!(404);
    }
    Ok(next.run(request).await)
}

#[laravel::input]
#[validate(anyone)]
struct ClientId {
    client_id: String,
}

async fn lookup(Valid(input): Valid<ClientId>) -> laravel::Result<Json<Value>> {
    let app = queries::active(&input.client_id)
        .await?
        .map(|app| json!({"id":app.client_id,"name":app.name,"callback":app.callback,"status":app.status}));
    Ok(Json(json!({"app":app})))
}

async fn pending() -> laravel::Result<Json<Value>> {
    let apps = Client::query()
        .filter(Client::status.eq("pending"))
        .order_by(Client::id)
        .get()
        .await?;
    Ok(Json(json!(
        apps.into_iter()
            .map(|a| json!({"id":a.client_id,"owner":a.owner,"name":a.name,"callback":a.callback}))
            .collect::<Vec<_>>()
    )))
}

async fn approve(Valid(input): Valid<ClientId>) -> laravel::Result<Json<Value>> {
    let approved = actions::approve_locally(&input.client_id).await?;
    Ok(Json(json!({"approved":approved})))
}

#[laravel::input]
#[validate(anyone)]
struct LegacyClient {
    id: String,
    owner: String,
    name: String,
    callback: String,
    status: String,
}

async fn import_client(Valid(input): Valid<LegacyClient>) -> laravel::Result<Json<Value>> {
    actions::import_client(&input.id, &input.owner, &input.name, &input.callback, &input.status).await?;
    Ok(Json(json!({"ok":true})))
}

async fn reconcile() -> laravel::Result<Json<Value>> {
    actions::recover_clients().await?;
    Ok(Json(json!({"ok":true})))
}

#[laravel::input]
#[validate(anyone)]
struct RecordActivity {
    account: u64,
    client_id: String,
    action: String,
}

async fn record(Valid(input): Valid<RecordActivity>) -> laravel::Result<Json<Value>> {
    actions::record_activity(input.account, &input.client_id, &input.action).await?;
    Ok(Json(json!({"ok":true})))
}

#[laravel::input]
#[validate(anyone)]
struct Recent {
    account: u64,
}

async fn recent(Valid(input): Valid<Recent>) -> laravel::Result<Json<Value>> {
    let events = Activity::query()
        .filter(Activity::account.eq(input.account))
        .order_by(Activity::id.desc())
        .limit(8)
        .get()
        .await?;
    Ok(Json(json!(
        events
            .into_iter()
            .map(|e| json!({"client":e.client_id,"action":e.action,"at":e.occurred_at*1000}))
            .collect::<Vec<_>>()
    )))
}

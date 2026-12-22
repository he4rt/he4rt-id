use crate::Client;
use laravel::model::create;

// A legacy record can seed a missing client once, never overwrite a later review.
pub async fn import_client(
    client_id: &str,
    owner: &str,
    name: &str,
    callback: &str,
    status: &str,
) -> laravel::Result<()> {
    if Client::query().filter(Client::client_id.eq(client_id)).exists().await? {
        return Ok(());
    }
    let status = match status {
        "active" | "pending" | "disabled" => status,
        _ => "disabled",
    };
    create!(Client {
        client_id,
        owner,
        name,
        project: client_id,
        callback,
        status,
        cleanup: status == "disabled"
    })
    .await?;
    Ok(())
}

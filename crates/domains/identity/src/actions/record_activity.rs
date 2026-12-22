use crate::Activity;
use laravel::model::create;

pub async fn record_activity(account: u64, client_id: &str, action: &str) -> laravel::Result<()> {
    if !matches!(
        action,
        "Acesso recusado" | "Acesso permitido" | "Login realizado" | "Acesso retirado"
    ) {
        return Err(laravel::Error::msg("Evento desconhecido"));
    }
    let occurred_at = laravel::now().timestamp().as_second();
    create!(Activity {
        account,
        client_id,
        action,
        occurred_at
    })
    .await?;
    Activity::query()
        .filter(Activity::occurred_at.lt(occurred_at - 30 * 86400))
        .delete()
        .await?;
    Ok(())
}

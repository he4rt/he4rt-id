use crate::{Attempt, ClientPolicy, Withdrawal};
use accounts::User;
use laravel::{auth::Authorizable, db};

pub async fn revoke_access(user: &User, client_id: &str, generation: &str) -> laravel::Result<bool> {
    user.authorize(ClientPolicy::connections, ()).await?;
    db::transaction(async |_| {
        if db::query!("SELECT authkestra.he4rt_withdraw({user.id}, {client_id}, {generation}::uuid)")
            .scalar::<bool>()
            .await?
            != Some(true)
        {
            return Ok(false);
        }
        Attempt::query()
            .filter(Attempt::account.eq(user.id) & Attempt::client_id.eq(client_id))
            .delete()
            .await?;
        laravel::model::create!(Withdrawal {
            account: user.id,
            client_id
        })
        .await?;
        super::record_activity(user.id, client_id, "Acesso retirado").await?;
        Ok(true)
    })
    .await
}

use crate::{Attempt, ClientPolicy, Grant, Withdrawal};
use accounts::User;
use laravel::{auth::Authorizable, db, model::create};

pub async fn revoke_access(user: &User, client_id: &str, generation: &str) -> laravel::Result<bool> {
    user.authorize(ClientPolicy::connections, ()).await?;
    db::transaction(async |_| {
        // The same lock that issuing takes. A code is either withdrawn here or never issued.
        db::table("users").lock_for_update().find::<User>(user.id).await?;
        let removed = Grant::query()
            .filter(Grant::account.eq(user.id) & Grant::client_id.eq(client_id))
            .filter(Grant::generation.eq(generation))
            .delete()
            .await?;
        // SQLite also counts the codes and tokens that go with the grant.
        if removed == 0 {
            return Ok(false);
        }
        Attempt::query()
            .filter(Attempt::account.eq(user.id) & Attempt::client_id.eq(client_id))
            .delete()
            .await?;
        create!(Withdrawal {
            account: user.id,
            client_id
        })
        .await?;
        super::record_activity(user.id, client_id, "Acesso retirado").await?;
        Ok(true)
    })
    .await
}

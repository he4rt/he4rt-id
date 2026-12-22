use super::{Gateway, Result, Value, ensure};
use sqlx::PgPool;
use std::{path::Path, process::Command};

fn rows(path: &Path, query: &str) -> Result<Vec<Value>> {
    let output = Command::new("sqlite3")
        .args(["-readonly", "-json"])
        .arg(path)
        .arg(query)
        .output()?;
    ensure!(output.status.success(), "Falha na leitura do registro anterior");
    if output.stdout.is_empty() {
        return Ok(vec![]);
    }
    Ok(serde_json::from_slice(&output.stdout)?)
}

pub async fn import(gateway: &Gateway, database: &str) -> Result<()> {
    let path = gateway.home.join("registry.sqlite");
    if !path.try_exists()? {
        return Ok(());
    }
    let pool = PgPool::connect(database).await?;
    let mut tx = pool.begin().await?;
    let first =
        sqlx::query("INSERT INTO authkestra.he4rt_imports(source) VALUES ('registry.sqlite') ON CONFLICT DO NOTHING")
            .execute(&mut *tx)
            .await?
            .rows_affected();
    if first == 0 {
        return Ok(());
    }
    for client in rows(&path, "SELECT id,owner,name,callback,status FROM apps")? {
        gateway.registry("clients", client).await?;
    }
    let withdrawals = rows(&path, "SELECT account,client FROM withdrawn")?;
    for row in &withdrawals {
        let account = row["account"]
            .as_i64()
            .ok_or_else(|| anyhow::anyhow!("Conta ausente"))?;
        let client = row["client"]
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Aplicação ausente"))?;
        sqlx::query("SELECT authkestra.he4rt_withdraw($1,$2,NULL)")
            .bind(account)
            .bind(client)
            .execute(&mut *tx)
            .await?;
        sqlx::query(
            "INSERT INTO public.identity_withdrawals(account,client_id) VALUES($1,$2)
            ON CONFLICT (account,client_id) DO NOTHING",
        )
        .bind(account)
        .bind(client)
        .execute(&mut *tx)
        .await?;
    }
    for row in rows(
        &path,
        "SELECT account,client,action,at FROM events WHERE client IS NOT NULL AND at>=1000*(unixepoch()-2592000) ORDER BY rowid",
    )? {
        sqlx::query("INSERT INTO public.identity_activity(account,client_id,action,occurred_at) VALUES($1,$2,$3,$4)")
            .bind(row["account"].as_i64())
            .bind(row["client"].as_str())
            .bind(row["action"].as_str())
            .bind(row["at"].as_i64().map(|at| at / 1000))
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    eprintln!("Retiradas importadas: {}", withdrawals.len());
    Ok(())
}

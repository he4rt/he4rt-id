//! IPC privado, um comando por linha. Erros enviados à ponte não incluem parâmetros ou tokens.
use serde::de::DeserializeOwned;
use serde_json::{Value, json};
use sqlx::{PgPool, postgres::PgPoolOptions};
use std::{env, io, time::Duration};
use tokio::io::{AsyncBufReadExt, BufReader};
use url::Url;

pub type Reply = Result<Value, &'static str>;
pub const INVALID: &str = "invalid_request";
pub const SERVER: &str = "server_error";

pub async fn configuration() -> Result<(String, PgPool), &'static str> {
    let issuer = env::var("ISSUER").map_err(|_| "ISSUER")?;
    let origin = Url::parse(&issuer).map_err(|_| "ISSUER")?;
    if origin.scheme() != "https" || origin.origin().ascii_serialization() != issuer {
        return Err("ISSUER");
    }
    let pool = PgPoolOptions::new()
        .max_connections(4)
        .acquire_timeout(Duration::from_secs(5))
        .connect(&env::var("DATABASE_URL").map_err(|_| "DATABASE_URL")?)
        .await
        .map_err(|_| "PostgreSQL indisponível")?;
    Ok((issuer, pool))
}

pub async fn serve<C: DeserializeOwned>(mut handle: impl AsyncFnMut(C) -> Reply) -> io::Result<()> {
    let mut lines = BufReader::new(tokio::io::stdin()).lines();
    while let Some(line) = lines.next_line().await? {
        let result = match serde_json::from_str(&line) {
            Ok(cmd) => handle(cmd).await,
            Err(_) => Err(INVALID),
        };
        println!("{}", result.unwrap_or_else(|error| json!({"error":error})));
    }
    Ok(())
}

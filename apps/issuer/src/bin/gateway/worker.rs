use super::ISSUER;
use anyhow::{Context, Result, ensure};
use serde_json::Value;
use std::{path::Path, process::Stdio, time::Duration};
use tokio::{
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
    process::Command,
    sync::{mpsc, oneshot},
    time::timeout,
};

pub struct Worker(mpsc::Sender<(Value, oneshot::Sender<Value>)>);

impl Worker {
    pub fn launch(home: &Path, name: &'static str, db: &str) -> Result<Self> {
        let mut command = Command::new(home.join("bin").join(name));
        command
            .env_clear()
            .env("DATABASE_URL", db)
            .env("ISSUER", ISSUER)
            .env("HE4RT_ID_REGISTRY", "true")
            .env("HE4RT_ID_ATTEMPTS", "true");
        if name == "userinfo" {
            command.env("TLS_CA", home.join("ca.pem"));
        }
        let mut process = command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .kill_on_drop(true)
            .spawn()?;
        let mut input = process.stdin.take().context("stdin")?;
        let mut output = BufReader::new(process.stdout.take().context("stdout")?).lines();
        let (sender, mut queue) = mpsc::channel::<(Value, oneshot::Sender<Value>)>(64);
        // Keep reading each reply even when the HTTP request has gone away.
        tokio::spawn(async move {
            loop {
                let (message, reply) = tokio::select! {
                    call=queue.recv()=>match call{Some(call)=>call,None=>return},
                    _=process.wait()=>break,
                };
                let exchange = async {
                    input.write_all(format!("{message}\n").as_bytes()).await?;
                    let response = output.next_line().await?.context("IPC")?;
                    Ok::<Value, anyhow::Error>(serde_json::from_str(&response)?)
                };
                match timeout(Duration::from_secs(25), exchange).await {
                    Ok(Ok(value)) => {
                        let _ = reply.send(value);
                    }
                    _ => break,
                }
            }
            eprintln!("Processo {name} indisponível");
            std::process::exit(1)
        });
        Ok(Self(sender))
    }

    pub async fn call(&self, message: Value) -> Result<Value> {
        let (tx, rx) = oneshot::channel();
        self.0
            .try_send((message, tx))
            .map_err(|_| anyhow::anyhow!("IPC ocupado"))?;
        Ok(rx.await?)
    }

    pub async fn required(&self, message: Value) -> Result<Value> {
        let reply = self.call(message).await?;
        ensure!(reply.get("error").is_none(), "Comando recusado");
        Ok(reply)
    }
}

#![cfg(unix)]

use std::io::{BufRead, BufReader, Write};
use std::os::unix::net::UnixListener;

use identity_admin::{IdentityAudit, actions::rotate_locally};
use laravel::testing::prelude::*;
use tempfile::TempDir;

fn local_signer() -> Application {
    let dir = tempfile::tempdir().unwrap();
    let socket = dir.path().join("issuer.sock");
    app::testing::configure()
        .with_envs([("HE4RT_ID", "true"), ("HE4RT_SOCKET", socket.to_str().unwrap())])
        .with_services(move |app| {
            app.instance(dir);
        })
        .create()
}

#[laravel::test(app = local_signer)]
async fn only_a_confirmed_rotation_reports_the_new_signing_key(_app: Application) -> laravel::Result<()> {
    let dir = laravel::resolve::<TempDir>().await?;
    let listener = UnixListener::bind(dir.path().join("issuer.sock"))?;
    let issuer = std::thread::spawn(move || {
        let old = r#"{"kid":"before","keys":1,"replicas":2}"#;
        let new = r#"{"kid":"after","keys":2,"replicas":2}"#;
        for (expected, response) in [
            (r#""command":"keys""#, old),
            (r#""expected":"before""#, new),
            (r#""command":"keys""#, new),
            (r#""expected":"after""#, r#"{"error":"unavailable"}"#),
        ] {
            let (mut socket, _) = listener.accept().unwrap();
            let mut request = String::new();
            BufReader::new(&socket).read_line(&mut request).unwrap();
            assert!(request.contains(expected));
            socket.write_all(response.as_bytes()).unwrap();
        }
    });
    assert_eq!(rotate_locally().await?.unwrap().kid, "after");
    assert!(rotate_locally().await?.is_none());
    let log = IdentityAudit::query().order_by(IdentityAudit::id).get().await?;
    assert!(log.iter().all(|entry| entry.actor_id.is_none()));
    assert_eq!(
        log.iter()
            .map(|entry| (entry.operation.as_str(), entry.target.as_str()))
            .collect::<Vec<_>>(),
        [
            ("key.requested", "before"),
            ("key.rotated", "after"),
            ("key.requested", "after"),
            ("key.unconfirmed", "after"),
        ],
    );
    issuer.join().unwrap();
    Ok(())
}

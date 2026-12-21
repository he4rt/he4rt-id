use integration_resend::Resend;
use laravel::http::client;
use laravel::testing::prelude::*;
use notifications::mail::{Direction, contracts::MailProvider};
use serde_json::json;

#[laravel::test]
async fn reads_sent_envelopes_and_all_attachment_pages(_app: Application) -> laravel::Result<()> {
    let http = client::fake()
        .with(
            "api.resend.com/emails/outgoing",
            json!({
                "id":"outgoing", "from":"sender@example.org", "to":["a@example.org"],
                "cc":["c@example.org"], "bcc":["b@example.org"], "reply_to":["r@example.org"],
                "html":"Hello", "tags":[{"name":"category","value":"orders"}]
            }),
        )
        .with(
            "api.resend.com/emails/outgoing/attachments",
            json!({"data":[{"id":"file1","size":44}],"has_more":true}),
        )
        .with(
            "api.resend.com/emails/outgoing/attachments?after=file1",
            json!({"data":[{"id":"file2","size":55}],"has_more":false}),
        );
    let provider = Resend::new("fake-resend");
    let content = provider.fetch(Direction::Outbound, "outgoing").await?;
    assert_eq!(content.envelope.bcc, ["b@example.org"]);
    assert_eq!(content.envelope.reply_to, ["r@example.org"]);
    assert_eq!(content.tags[0].1, "orders");
    assert_eq!(content.attachments.len(), 2);
    http.assert_sent(|request| request.has_header("Authorization", "Bearer fake-resend"));
    http.assert_sent_count(3);
    Ok(())
}

#[laravel::test]
async fn refuses_mismatched_responses_and_does_not_include_payloads_in_errors(_app: Application) {
    let http = client::fake()
        .with(
            "api.resend.com/emails/first",
            json!({"id":"other","from":"private@example.org"}),
        )
        .with(
            "api.resend.com/emails/second",
            client::response().status(429).json(json!({"error":"private"})),
        )
        .with("api.resend.com/emails/third", client::failed_connection());
    for id in ["first", "second", "third", "../first"] {
        let Err(error) = Resend::new("fake-resend").fetch(Direction::Outbound, id).await else {
            panic!("expected a provider error")
        };
        assert!(!error.to_string().contains("private"));
    }
    http.assert_sent_count(3);
}

#[laravel::test]
async fn downloads_only_from_resend_without_forwarding_the_key(_app: Application) -> laravel::Result<()> {
    let http = client::fake()
        .with(
            "api.resend.com/emails/receiving/mail/attachments/file",
            json!({"id":"file", "download_url":"https://cdn.resend.app/file?signature=test"}),
        )
        .with("cdn.resend.app/file?signature=test", client::response().body("abc"));
    let file = notifications::mail::Attachment {
        id: "file".into(),
        size: 3,
        filename: "test.txt".into(),
        content_type: "text/plain".into(),
        content_id: None,
    };
    let bytes = Resend::new("test").download(Direction::Inbound, "mail", &file).await?;
    assert_eq!(bytes, b"abc");
    http.assert_sent(|request| {
        request.url().starts_with("https://cdn.resend.app/") && request.header("Authorization").is_none()
    });
    http.assert_sent_count(2);
    Ok(())
}

#[laravel::test]
async fn rejects_wrong_hosts_redirects_and_larger_files(_app: Application) {
    let http = client::fake()
        .with(
            "api.resend.com/emails/msg/attachments/bad",
            json!({"id":"bad","download_url":"https://cdn.resend.app.example.org/file"}),
        )
        .with(
            "api.resend.com/emails/msg/attachments/size",
            json!({"id":"size","download_url":"https://outbound-cdn.resend.com/size?signature=private"}),
        )
        .with(
            "api.resend.com/emails/msg/attachments/redirect",
            json!({"id":"redirect","download_url":"https://outbound-cdn.resend.com/redirect"}),
        )
        .with(
            "outbound-cdn.resend.com/size?signature=private",
            client::response().body("too-long"),
        )
        .with(
            "outbound-cdn.resend.com/redirect",
            client::response()
                .status(302)
                .header("Location", "https://example.org/elsewhere"),
        );
    for id in ["bad", "size", "redirect"] {
        let file = notifications::mail::Attachment {
            id: id.into(),
            size: 1,
            filename: "test".into(),
            content_type: "text/plain".into(),
            content_id: None,
        };
        let err = Resend::new("test")
            .download(Direction::Outbound, "msg", &file)
            .await
            .unwrap_err();
        assert!(!err.to_string().contains("private"));
    }
    http.assert_sent_count(5);
}

#[laravel::test]
async fn a_denied_read_stops_retries(_app: Application) {
    let http = client::fake().with("api.resend.com/emails/denied", 403);
    let Err(error) = Resend::new("fake").fetch(Direction::Outbound, "denied").await else {
        panic!("expected refused read")
    };
    assert!(
        error
            .downcast_ref::<notifications::mail::contracts::ProviderRefusal>()
            .is_some()
    );
    http.assert_sent_count(1);
}

#[laravel::test]
async fn restores_a_local_copy_using_the_matching_remote_identifier(_app: Application) -> laravel::Result<()> {
    let http = client::fake()
        .with(
            "api.resend.com/emails/out/attachments",
            json!({"data":[{"id":"remote","filename":"logo.png","size":3,"content_id":"logo"}],"has_more":false}),
        )
        .with(
            "api.resend.com/emails/out/attachments/remote",
            json!({"id":"remote","download_url":"https://outbound-cdn.resend.com/logo"}),
        )
        .with("outbound-cdn.resend.com/logo", client::response().body("abc"));
    let file = notifications::mail::Attachment {
        id: "local-0".into(),
        filename: "logo.png".into(),
        size: 3,
        content_type: "image/png".into(),
        content_id: Some("logo".into()),
    };
    assert_eq!(
        Resend::new("test").download(Direction::Outbound, "out", &file).await?,
        b"abc"
    );
    http.assert_sent_count(3);
    Ok(())
}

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
async fn asks_for_a_fresh_download_url_for_the_selected_attachment(_app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "api.resend.com/emails/receiving/mail/attachments/file",
        json!({
            "id":"file", "download_url":"https://cdn.example.org/temp"
        }),
    );
    let link = Resend::new("test")
        .attachment_url(Direction::Inbound, "mail", "file")
        .await?;
    assert_eq!(link, "https://cdn.example.org/temp");
    http.assert_sent_count(1);
    Ok(())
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

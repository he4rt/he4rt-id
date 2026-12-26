use laravel::http::client;
use laravel::queue;
use laravel::testing::{TestResponse, prelude::*};
use notifications::mail::{Direction, MailEvent, MailMessage, Status, jobs::SyncMessage, queries};
use serde_json::json;
use standardwebhooks::Webhook;

const SECRET: &str = "whsec_YW4taW52ZW50ZWQtdGVzdC1vbmx5LWtleQ==";
const URL: &str = "/webhooks/resend";

fn create() -> Application {
    app::testing::configure()
        .with_envs([("RESEND_WEBHOOK_SECRET", SECRET), ("RESEND_API_KEY", "test-key")])
        .create()
}

fn payload(kind: &str, second: u8) -> String {
    json!({
        "type": kind, "created_at": format!("2026-02-03T10:01:{second:02}.000Z"),
        "data": { "email_id":"msg-one", "from": "sender@example.org", "to": ["reader@example.org"],
            "subject":"  Example  ", "extra": "private metadata" }
    })
    .to_string()
}

async fn deliver(app: &Application, id: &str, body: &str, skew: i64, tamper: bool) -> TestResponse {
    let ts = laravel::now().timestamp().as_second() + skew;
    let signature = Webhook::new(SECRET).unwrap().sign(id, ts, body.as_bytes()).unwrap();
    app.post(URL)
        .header("content-type", "application/json")
        .header("svix-id", id)
        .header("svix-timestamp", ts.to_string())
        .header("svix-signature", signature)
        .body(if tamper { format!("{body} ") } else { body.to_owned() })
        .await
}

#[laravel::test]
async fn an_unconfigured_webhook_fails_closed(app: Application) {
    deliver(&app, "one", &payload("email.sent", 1), 0, false)
        .await
        .assert_status(503);
    app.assert_database_count("mail_messages", 0).await;
}

#[laravel::test(app = create)]
async fn only_recent_signatures_over_exact_bytes_can_write(app: Application) {
    let queue = queue::fake();
    let body = payload("email.sent", 1);
    app.post(URL).json(json!({})).await.assert_unauthorized();
    for (skew, tamper) in [(0, true), (-600, false), (600, false)] {
        deliver(&app, "one", &body, skew, tamper).await.assert_unauthorized();
    }
    deliver(&app, "one", &body.replace("msg-one", "../other"), 0, false)
        .await
        .assert_status(400);
    deliver(&app, "one", &payload("domain.updated", 1), 0, false)
        .await
        .assert_no_content();
    app.assert_database_count("mail_messages", 0).await;
    queue.assert_nothing_pushed();
}

#[laravel::test(app = create)]
async fn a_duplicate_and_a_late_event_keep_the_complete_timeline_and_current_status(
    app: Application,
) -> laravel::Result<()> {
    let queue = queue::fake();
    let first = payload("email.delivered", 4);
    deliver(&app, "one", &first, 0, false).await.assert_no_content();
    deliver(&app, "one", &first, 0, false).await.assert_no_content();
    deliver(&app, "two", &payload("email.sent", 1), 0, false)
        .await
        .assert_no_content();
    app.assert_database_count("mail_messages", 1).await;
    app.assert_database_count("mail_events", 2).await;
    let message = MailMessage::query().first_or_fail().await?;
    assert_eq!(message.status, Status::Delivered);
    assert_eq!(message.subject, "  Example  ");
    queue.assert_pushed_where::<SyncMessage>(|job| job.message_id == message.id);
    let event = MailEvent::query()
        .filter(MailEvent::event_id.eq("one"))
        .first_or_fail()
        .await?;
    assert!(!event.payload.contains("private metadata"));
    let (detail, original) = event.decode()?;
    assert_eq!(original, first);
    assert!(detail.is_none());
    Ok(())
}

#[laravel::test(app = create)]
async fn a_received_email_fetches_its_body_once_and_keeps_the_attachments(app: Application) -> laravel::Result<()> {
    let _disk = laravel::storage::fake("local")?;
    let http = client::fake()
        .with(
            "api.resend.com/emails/receiving/msg-one",
            json!({
                "id":"msg-one","from":"sender@example.org","to":["reader@example.org"],"subject":"Incoming",
                "text":"confidential","html":"<em>confidential</em>","headers":{"mime-version":"1.0"},
                "attachments":[{"id":"file-a","filename":"hello.pdf","size":5,"content_type":"application/pdf"}]
            }),
        )
        .with(
            "api.resend.com/emails/receiving/msg-one/attachments/file-a",
            json!({"id":"file-a","download_url":"https://cdn.resend.app/file-a?signature=example"}),
        )
        .with(
            "cdn.resend.app/file-a?signature=example",
            client::response().body("hello"),
        );
    for _ in 0..2 {
        deliver(&app, "one", &payload("email.received", 2), 0, false)
            .await
            .assert_no_content();
    }
    let message = MailMessage::query().first_or_fail().await?;
    assert_eq!(message.direction, Direction::Inbound);
    assert!(message.synced_at.is_some());
    let content = queries::content(&message).await?.unwrap();
    assert_eq!(content.text.as_deref(), Some("confidential"));
    assert_eq!(content.attachments[0].filename, "hello.pdf");
    let stored: String = laravel::db::table("mail_contents").value("content").await?.unwrap();
    assert!(!stored.contains("confidential"));
    let (_, file) = queries::attachment(&message, "file-a").await?.unwrap();
    assert_eq!(
        laravel::storage::disk("local")?.get(&file.object_key).await?.as_ref(),
        b"hello"
    );
    assert!(!stored.contains("signature=example"));
    http.assert_sent_count(3);
    Ok(())
}

#[laravel::test(app = create)]
async fn all_email_notifications_keep_their_status_and_future_events_do_not_hide_it(
    app: Application,
) -> laravel::Result<()> {
    let _queue = queue::fake();
    let kinds = [
        ("scheduled", Status::Scheduled),
        ("sent", Status::Sent),
        ("delivery_delayed", Status::Delayed),
        ("delivered", Status::Delivered),
        ("opened", Status::Opened),
        ("clicked", Status::Clicked),
        ("complained", Status::Complained),
        ("bounced", Status::Bounced),
        ("failed", Status::Failed),
        ("suppressed", Status::Suppressed),
        ("future", Status::Unknown),
    ];
    for (index, (name, kind)) in kinds.into_iter().enumerate() {
        let body = payload(&format!("email.{name}"), index as u8);
        deliver(&app, name, &body, 0, false).await.assert_no_content();
        let row = MailEvent::query()
            .filter(MailEvent::event_id.eq(name))
            .first_or_fail()
            .await?;
        assert_eq!(row.kind, kind);
    }
    assert_eq!(MailMessage::query().first_or_fail().await?.status, Status::Suppressed);
    Ok(())
}

fn tracked() -> Application {
    app::testing::configure()
        .with_envs([
            ("RESEND_WEBHOOK_SECRET", SECRET),
            ("RESEND_API_KEY", "test-key"),
            ("MAIL_MAILER", "better-mail"),
        ])
        .create()
}

#[laravel::test(app = tracked)]
async fn a_template_test_is_tracked_as_a_single_delivery_with_fictitious_links(
    app: Application,
) -> laravel::Result<()> {
    use notifications::mail::{actions, templates::Catalog};

    let http = client::fake()
        .with("api.resend.com/emails", json!({"id":"template-test"}))
        .prevent_stray_requests();
    let catalog = laravel::resolve::<Catalog>().await?;
    actions::send_template_test(&catalog, "laravel::auth.reset-password", "preview@example.org").await?;
    http.assert_sent_count(1);
    http.assert_sent(|request| {
        let body = request.data();
        body["to"] == json!(["preview@example.org"])
            && body["subject"] == "[Teste] Reset your password"
            && body["cc"].is_null()
            && body["bcc"].is_null()
            && body["tags"][0] == json!({"name":"better_mail","value":"test"})
    });
    app.assert_database_count("mail_messages", 1).await;
    let sent = MailMessage::query().first_or_fail().await?;
    assert_eq!(sent.status, Status::Accepted);
    let content = queries::content(&sent).await?.unwrap();
    assert!(!content.is_private());
    assert!(content.html.unwrap().contains("https://example.org/preview"));
    assert!(content.text.unwrap().contains("https://example.org/preview"));
    Ok(())
}

#[laravel::test(app = tracked)]
async fn tracked_send_stores_local_files_before_the_webhook_and_joins_later_events(
    app: Application,
) -> laravel::Result<()> {
    use laravel::mail::{self, Attachment, Message};

    let _disk = laravel::storage::fake("local")?;
    let http = client::fake()
        .with("api.resend.com/emails", json!({"id":"msg-one"}))
        .prevent_stray_requests();
    mail::to("reader@example.org")
        .queue(
            Message::new()
                .subject("Comprovante")
                .html("<img src='cid:logo'>")
                .text("Recibo")
                .cc("cc@example.org")
                .reply_to("reply@example.org")
                .tag("category", "order")
                .tag("app_env", "fake")
                .header("X-Example", "invoice")
                .embed("logo", Attachment::from_bytes("abc", "logo.png")),
        )
        .await?;
    let sent = MailMessage::query().first_or_fail().await?;
    assert_eq!(sent.external_id, "msg-one");
    assert_eq!(sent.status, Status::Accepted);
    assert!(sent.synced_at.is_some());
    let send_id = sent.transport_id.as_deref().unwrap();
    http.assert_sent(|req| req.has_header("Idempotency-Key",send_id)
        && req.data()["attachments"][0]["content"]=="YWJj"
        && req.data()["attachments"][0]["content_id"]=="logo"
        && req.data()["headers"]["X-Example"]=="invoice"
        && req.data()["tags"]==json!([{"name":"category","value":"order"},{"name":"mail_id","value":send_id},{"name":"app_env","value":"testing"}]));
    let content = queries::content(&sent).await?.unwrap();
    assert_eq!(content.envelope.cc, ["cc@example.org"]);
    assert_eq!(content.envelope.reply_to, ["reply@example.org"]);
    let (attachment, stored) = queries::attachment(&sent, &content.attachments[0].id).await?.unwrap();
    assert_eq!(attachment.content_id.as_deref(), Some("logo"));
    assert_eq!(
        laravel::storage::disk("local")?.get(&stored.object_key).await?.as_ref(),
        b"abc"
    );
    let mut event: serde_json::Value = serde_json::from_str(&payload("email.delivered", 4))?;
    event["data"]["tags"] = json!({"mail_id":send_id,"app_env":"testing"});
    deliver(&app, "delivery", &event.to_string(), 0, false)
        .await
        .assert_no_content();
    assert_eq!(MailMessage::find_or_fail(sent.id).await?.status, Status::Delivered);
    app.assert_database_count("mail_messages", 1).await;
    app.assert_database_count("mail_events", 2).await;
    app.assert_database_count("mail_attachments", 1).await;
    http.assert_sent_count(1);
    Ok(())
}

#[laravel::test(app = tracked)]
async fn tracked_refusals_are_saved_and_transient_failures_stay_pending(app: Application) -> laravel::Result<()> {
    use laravel::mail::{self, Message};
    let http = client::fake().with("api.resend.com/emails", client::sequence().push(422).push(429));
    for (subject, state) in [("refused", Status::Failed), ("retry", Status::Pending)] {
        assert!(
            mail::to("reader@example.org")
                .send(Message::new().subject(subject).text("Hello"))
                .await
                .is_err()
        );
        let msg = MailMessage::query()
            .filter(MailMessage::subject.eq(subject))
            .first_or_fail()
            .await?;
        assert_eq!(msg.status, state);
        assert_eq!(queries::content(&msg).await?.unwrap().text.as_deref(), Some("Hello"));
    }
    app.assert_database_count("mail_events", 1).await;
    http.assert_sent_count(2);
    Ok(())
}

#[laravel::test(app = tracked)]
async fn tracked_foreign_environments_are_ignored_but_external_receipts_still_arrive(
    app: Application,
) -> laravel::Result<()> {
    let _queue = queue::fake();
    let mut event: serde_json::Value = serde_json::from_str(&payload("email.sent", 2))?;
    event["data"]["tags"] = json!([{"name":"mail_id","value":"external"},{"name":"app_env","value":"production"}]);
    deliver(&app, "foreign", &event.to_string(), 0, false)
        .await
        .assert_no_content();
    app.assert_database_count("mail_messages", 0).await;
    deliver(&app, "inbound", &payload("email.received", 3), 0, false)
        .await
        .assert_no_content();
    app.assert_database_count("mail_messages", 1).await;
    Ok(())
}

fn identity() -> Application {
    app::testing::configure()
        .with_envs([
            ("HE4RT_ID", "true"),
            ("RESEND_WEBHOOK_SECRET", SECRET),
            ("RESEND_API_KEY", "test-key"),
            ("MAIL_MAILER", "better-mail"),
        ])
        .create()
}

#[laravel::test(app = identity)]
async fn identity_only_archives_receipts_for_its_own_deliveries(app: Application) -> laravel::Result<()> {
    use laravel::mail::{self, Message};

    let http = client::fake()
        .with("api.resend.com/emails", json!({"id":"msg-one"}))
        .prevent_stray_requests();
    let queue = queue::fake();
    let body = payload("email.delivered", 2);
    let mut other: serde_json::Value = serde_json::from_str(&body)?;
    other["data"]["tags"] = json!({"mail_id":"other-app","app_env":"testing"});
    deliver(&app, "foreign", &other.to_string(), 0, false)
        .await
        .assert_no_content();
    deliver(&app, "unknown", &body, 0, false).await.assert_no_content();
    deliver(&app, "inbound", &payload("email.received", 2), 0, false)
        .await
        .assert_no_content();
    app.assert_database_count("mail_messages", 0).await;
    app.assert_database_count("mail_events", 0).await;
    queue.assert_nothing_pushed();

    mail::to("reader@example.org")
        .send(Message::new().subject("Receipt").text("Hello"))
        .await?;
    let sent = MailMessage::query().first_or_fail().await?;
    other["data"]["email_id"] = json!("different-message");
    other["data"]["tags"]["mail_id"] = json!(sent.transport_id);
    deliver(&app, "mismatch", &other.to_string(), 0, false)
        .await
        .assert_no_content();
    deliver(&app, "ours", &body, 0, false).await.assert_no_content();
    app.assert_database_count("mail_messages", 1).await;
    app.assert_database_count("mail_events", 2).await;
    assert_eq!(MailMessage::find_or_fail(sent.id).await?.status, Status::Delivered);
    http.assert_sent_count(1);
    Ok(())
}

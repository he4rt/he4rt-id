mod common;

use accounts::User;
use async_trait::async_trait;
use common::create;
use laravel::mail::{self, Message};
use laravel::queue;
use laravel::testing::prelude::*;
use notifications::mail::{
    Attachment, Content, Direction, Envelope, IncomingEvent, MailMessage, Status, actions, contracts::MailProvider,
    jobs::SyncMessage,
};
use std::sync::Arc;

const URL: &str = "/admin/setup/mail";
const TEST: &str = "/admin/setup/mail/test";
const TEMPLATE_TESTS: &str = "/admin/setup/mail/templates/tests";
const RECIPIENTS: &str = "/admin/setup/mail/recipients";

struct Example {
    connected: bool,
}
#[async_trait]
impl MailProvider for Example {
    fn name(&self) -> &'static str {
        "example"
    }
    fn is_configured(&self) -> bool {
        self.connected
    }
    async fn fetch(&self, _: Direction, id: &str) -> laravel::Result<Content> {
        Ok(Content {
            envelope: Envelope {
                from: "demo@example.org".into(),
                to: vec!["client@example.org".into()],
                bcc: vec!["secret@example.org".into()],
                subject: "Comprovante".into(),
                ..Default::default()
            },
            text: Some(
                if id == "secret" {
                    "https://app.example.org/reset-password/hidden"
                } else {
                    "Confirmação"
                }
                .into(),
            ),
            attachments: vec![Attachment {
                id: "doc".into(),
                filename: "Recibo.pdf".into(),
                content_type: "application/pdf".into(),
                size: 8,
                content_id: Some("inline-doc".into()),
            }],
            ..Default::default()
        })
    }
    async fn download(&self, _: Direction, _: &str, file: &Attachment) -> laravel::Result<Vec<u8>> {
        assert!(self.connected);
        assert_eq!(file.id, "doc");
        Ok(b"document".to_vec())
    }
}

async fn archive(app: &Application, id: &str, kind: Status) -> laravel::Result<String> {
    app.swap_as(Arc::new(Example { connected: true }) as Arc<dyn MailProvider>);
    actions::archive_event(IncomingEvent {
        provider: "example",
        transport_id: None,
        event_id: format!("{id}-{kind:?}"),
        external_id: id.into(),
        direction: if kind == Status::Received {
            Direction::Inbound
        } else {
            Direction::Outbound
        },
        envelope: Envelope::default(),
        kind,
        occurred_at: laravel::now().timestamp(),
        detail: None,
        payload: "provider secret".into(),
    })
    .await?;
    let message = MailMessage::query()
        .filter(MailMessage::external_id.eq(id))
        .first_or_fail()
        .await?;
    Ok(format!("{URL}/{}", message.id))
}

#[laravel::test(app = create)]
async fn only_administrators_can_use_the_archive(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _disk = laravel::storage::fake("local")?;
    let path = archive(&app, "out", Status::Sent).await?;
    let requests = || {
        [
            app.get(URL),
            app.get(TEST),
            app.post(TEST),
            app.get(RECIPIENTS),
            app.post(TEMPLATE_TESTS),
            app.get(&path),
            app.get(format!("{path}/attachments/doc")),
            app.post(format!("{path}/redeliveries")),
            app.post(format!("{path}/synchronizations")),
        ]
    };
    for request in requests() {
        request.await.assert_unauthorized();
    }
    for request in requests() {
        request.acting_as(&user).await.assert_forbidden();
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn admins_can_filter_the_history_and_follow_a_message_without_raw_payloads(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let _disk = laravel::storage::fake("local")?;
    let path = archive(&app, "out", Status::Delivered).await?;
    archive(&app, "out", Status::Opened).await?;
    archive(&app, "in", Status::Received).await?;
    app.get(format!("{URL}?search=comprovante&direction=outbound&state=opened"))
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("mail/index")
        .equals("total", 1)
        .equals("messages.0.state.value", "opened")
        .equals("totals.delivered", 1)
        .equals("totals.opened", 1)
        .missing("messages.0.content")
        .missing("messages.0.bcc");
    app.get(&path)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("mail/show")
        .equals("content.text", "Confirmação")
        .equals("content.attachments.0.filename", "Recibo.pdf")
        .equals("content.attachments.0.archived", true)
        .missing("content.attachments.0.objectKey")
        .has_count("events", 2)
        .equals("canResend", true)
        .missing("events.0.payload")
        .missing("content.attachments.0.url")
        .missing("content.headers");
    app.get(format!("{path}/attachments/doc"))
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_download("Recibo.pdf")
        .assert_see("document");
    app.get(format!("{path}/attachments/wrong"))
        .acting_as(&admin)
        .await
        .assert_not_found();
    Ok(())
}

#[laravel::test(app = create)]
async fn private_and_incoming_emails_cannot_be_resent(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let _disk = laravel::storage::fake("local")?;
    let secret = archive(&app, "secret", Status::Sent).await?;
    let incoming = archive(&app, "in", Status::Received).await?;
    let mail = mail::fake();
    app.get(&secret)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("private", true)
        .equals("canResend", false)
        .missing("content.text");
    app.get(format!("{secret}/attachments/doc"))
        .acting_as(&admin)
        .await
        .assert_not_found();
    for path in [&secret, &incoming] {
        app.post(format!("{path}/redeliveries"))
            .acting_as(&admin)
            .form([("recipient", "replacement@example.org")])
            .await
            .assert_invalid(&["recipient"]);
    }
    mail.assert_queued_times::<Message>(0);
    Ok(())
}

#[laravel::test(app = create)]
async fn a_copy_only_goes_to_the_confirmed_recipient(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let _disk = laravel::storage::fake("local")?;
    let path = archive(&app, "copy", Status::Delivered).await?;
    app.swap_as(Arc::new(Example { connected: false }) as Arc<dyn MailProvider>);
    app.get(&path)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("content.attachments.0.archived", true)
        .equals("canFetch", false)
        .equals("canResend", true);
    app.get(format!("{path}/attachments/doc"))
        .acting_as(&admin)
        .await
        .assert_download("Recibo.pdf");
    let mail = mail::fake();
    app.post(format!("{path}/redeliveries"))
        .acting_as(&admin)
        .form([("recipient", "invalid")])
        .await
        .assert_invalid(&["recipient"]);
    app.post(format!("{path}/redeliveries"))
        .acting_as(&admin)
        .form([("recipient", "replacement@example.org")])
        .await
        .assert_redirect_to(&path);
    mail.assert_queued_where::<Message>(|email| {
        email.has_to("replacement@example.org")
            && !email.has_to("client@example.org")
            && !email.has_bcc("secret@example.org")
            && email.subject() == "Comprovante"
            && email.attachments().len() == 1
            && email.attachments()[0].file_name() == "Recibo.pdf"
            && email.attachments()[0].content_id() == Some("inline-doc")
            && email.attachments()[0].url().is_none()
    });
    Ok(())
}

#[laravel::test(app = create)]
async fn test_messages_validate_input_and_allow_a_small_attachment(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let mail = mail::fake();
    app.get(TEST)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("mail/test")
        .equals("recipient", &admin.email)
        .equals("mailer", "log");
    app.post(TEST)
        .acting_as(&admin)
        .form([("recipient", "invalid")])
        .await
        .assert_invalid(&["recipient", "subject", "body"]);
    app.post(TEST)
        .acting_as(&admin)
        .attach(
            "attachment",
            laravel::http::client::Attachment::from_data("Not an image", "fake.png"),
        )
        .form([
            ("recipient", "test@example.org"),
            ("subject", "Teste"),
            ("body", "Exemplo"),
        ])
        .await
        .assert_invalid(&["attachment"]);
    app.post(TEST)
        .acting_as(&admin)
        .attach(
            "attachment",
            laravel::http::client::Attachment::fake_image("dot.png", 5, 5),
        )
        .form([
            ("recipient", "testing@example.org"),
            ("subject", "Teste"),
            ("body", "Olá"),
        ])
        .await
        .assert_redirect_to(URL);
    mail.assert_queued_to::<Message>("testing@example.org");
    Ok(())
}

#[laravel::test(app = create)]
async fn an_admin_can_request_a_missing_body(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let path = {
        let _queue = queue::fake();
        archive(&app, "pending", Status::Sent).await?
    };
    let queue = queue::fake();
    app.post(format!("{path}/synchronizations"))
        .acting_as(&admin)
        .await
        .assert_redirect_to(&path);
    queue.assert_pushed::<SyncMessage>();
    Ok(())
}

#[laravel::test(app = create)]
async fn only_admins_can_preview_discovered_email_templates(app: Application) -> laravel::Result<()> {
    let path = format!("{URL}/templates");
    let user = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let mail = mail::fake();
    let queue = queue::fake();
    app.get(&path).await.assert_unauthorized();
    app.get(&path).acting_as(&user).await.assert_forbidden();
    for unknown in ["panel-admin::app", "laravel::mail.layout", "../app", "unregistered"] {
        app.get(format!("{path}?template={unknown}"))
            .acting_as(&admin)
            .await
            .assert_not_found();
    }
    let index = app.get(&path).acting_as(&admin).await;
    let listing = index.assert_ok().assert_inertia();
    listing
        .component("mail/templates")
        .has("templates")
        .has("preview.html")
        .equals("recipient", &admin.email)
        .equals("mailer", "log");
    for (name, subject, body) in [
        ("laravel::auth.reset-password", "Redefina sua senha", "Recuperar acesso"),
        (
            "laravel::auth.verify-email",
            "Confirme seu e-mail",
            "Confirme seu e-mail",
        ),
        (
            "better-mail::mail.test-message",
            "Teste de entrega",
            "Esta mensagem confirma",
        ),
    ] {
        let response = app.get(format!("{path}?template={name}")).acting_as(&admin).await;
        let inertia = response.assert_ok().assert_inertia();
        inertia
            .equals("selected", name)
            .equals("preview.subject", subject)
            .missing("preview.token")
            .equals("preview.to", serde_json::json!([]));
        let variables = inertia.prop("preview.variables").unwrap().as_array().unwrap();
        assert_eq!(variables.len(), 2, "{name} {variables:?}");
        let globals = inertia.prop("preview.globals").unwrap().as_array().unwrap();
        for key in ["app_name", "app_url", "mail_logo", "mail_text"] {
            assert!(globals.iter().any(|value| value == key), "{name} {globals:?}");
        }
        if name.starts_with("laravel::") {
            let mut archived = Content::default();
            archived.envelope.subject = subject.to_owned();
            assert!(archived.is_private());
            assert_eq!(variables[0]["path"], "minutes");
            assert!(variables[0]["value"].as_u64().is_some_and(|n| n > 0));
            assert_eq!(variables[1]["path"], "url");
            assert_eq!(variables[1]["value"], "https://example.org/preview");
            assert_eq!(variables[1]["origin"], "mailable");
        } else {
            assert_eq!(variables[0]["path"], "body");
            assert_eq!(variables[1]["path"], "subject");
            assert_eq!(variables[1]["value"], subject);
            assert_eq!(variables[1]["origin"], "example");
        }
        for key in ["preview.html", "preview.text"] {
            let content = inertia.prop(key).and_then(|value| value.as_str()).unwrap();
            assert!(content.to_lowercase().contains(&body.to_lowercase()), "{name} {key}");
            assert!(!content.contains(&admin.email));
        }
    }
    app.assert_database_count("mail_messages", 0).await;
    mail.assert_nothing_sent();
    queue.assert_nothing_pushed();
    Ok(())
}

#[laravel::test(app = create)]
async fn admins_can_look_up_test_recipients_by_name_or_email(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory()
        .state(|user, _| user.name("Pessoa Exemplo").email("test-recipient@example.org"))
        .create()
        .await?;
    for search in ["Pessoa", "test-recipient"] {
        app.get(format!("{RECIPIENTS}?search={search}"))
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_exact_json(serde_json::json!([{ "name": user.name, "email": user.email }]));
    }
    for search in ["", "a", "unknown-address"] {
        app.get(format!("{RECIPIENTS}?search={search}"))
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_exact_json(serde_json::json!([]));
    }
    Ok(())
}

#[laravel::test(app = create)]
async fn template_tests_queue_only_the_catalog_preview_for_the_chosen_address(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();
    for name in [
        "better-mail::mail.test-message",
        "laravel::auth.reset-password",
        "laravel::auth.verify-email",
    ] {
        let page = app
            .get(format!("{URL}/templates?template={name}"))
            .acting_as(&admin)
            .await;
        let preview = page.assert_ok().assert_inertia();
        let subject = format!("[Teste] {}", preview.prop("preview.subject").unwrap().as_str().unwrap());
        let html = preview.prop("preview.html").unwrap().as_str();
        let text = preview.prop("preview.text").unwrap().as_str();
        if name.starts_with("laravel::") {
            let mut archived = Content::default();
            archived.envelope.subject = subject.to_owned();
            assert!(!archived.is_private());
            assert!(html.unwrap().contains("https://example.org/preview"));
        }
        app.post(TEMPLATE_TESTS)
            .acting_as(&admin)
            .form([
                ("template", name),
                ("recipient", user.email.as_str()),
                ("subject", "Outro assunto"),
                ("html", "<p>Outro conteúdo</p>"),
                ("bcc", admin.email.as_str()),
            ])
            .follow_redirects()
            .await
            .assert_ok()
            .assert_inertia()
            .component("mail/templates")
            .equals("selected", name)
            .equals(
                "status",
                "Teste adicionado à fila para registro no log. Nenhum e-mail será entregue.",
            );
        mail.assert_queued_where::<Message>(|message| {
            message.has_to(&user.email)
                && !message.has_bcc(&admin.email)
                && message.subject() == subject
                && message.html() == html
                && message.text() == text
        });
    }
    mail.assert_queued_times::<Message>(3);
    Ok(())
}

#[laravel::test(app = create)]
async fn template_tests_reject_invalid_addresses_and_unknown_views(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let mail = mail::fake();
    app.post(TEMPLATE_TESTS)
        .acting_as(&admin)
        .form([("recipient", "invalid")])
        .await
        .assert_invalid(&["recipient", "template"]);
    for name in ["../app", "panel-admin::app", "laravel::mail.layout"] {
        app.post(TEMPLATE_TESTS)
            .acting_as(&admin)
            .form([("template", name), ("recipient", "test@example.org")])
            .await
            .assert_invalid(&["template"]);
    }
    mail.assert_queued_times::<Message>(0);
    Ok(())
}

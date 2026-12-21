use laravel::db::{self, col};
use notifications::mail::{Content, MailEvent, MailMessage, Status, queries};

use super::data::{Directory, Event, MessagePage, Row, Totals};
use super::requests::ListMessages;

pub async fn directory(filters: ListMessages) -> laravel::Result<Directory> {
    let mut query = MailMessage::query();
    let search = filters.search.trim();
    if !search.is_empty() {
        query = query.filter(
            MailMessage::sender.contains(search)
                | MailMessage::recipients.contains(search)
                | MailMessage::subject.contains(search)
                | MailMessage::external_id.eq(search),
        );
    }
    if let Some(direction) = filters.direction {
        query = query.filter(MailMessage::direction.eq(direction));
    }
    if let Some(state) = filters.state {
        query = query.filter(MailMessage::status.eq(state));
    }
    let page = query
        .order_by(MailMessage::last_event_at.desc())
        .order_by(MailMessage::id.desc())
        .paginate(15)
        .page(Some(u64::from(filters.page)))
        .await?;
    let states = [
        Status::Pending,
        Status::Accepted,
        Status::Scheduled,
        Status::Sent,
        Status::Delayed,
        Status::Delivered,
        Status::Opened,
        Status::Clicked,
        Status::Bounced,
        Status::Failed,
        Status::Suppressed,
        Status::Complained,
        Status::Received,
        Status::Unknown,
    ];
    Ok(Directory {
        filters,
        states: states.into_iter().map(Into::into).collect(),
        totals: totals().await?,
        page_size: page.per_page(),
        total: page.total(),
        messages: page.into_items().into_iter().map(Row::from).collect(),
    })
}

async fn totals() -> laravel::Result<Totals> {
    let counts: Vec<(String, u64)> = db::table("mail_events")
        .select(("kind", col("message_id").count_distinct().alias("messages")))
        .group_by(["kind"])
        .get()
        .await?;
    let mut totals = Totals::default();
    for (kind, count) in counts {
        match kind.as_str() {
            "delivered" => totals.delivered = count,
            "opened" => totals.opened = count,
            "clicked" => totals.clicked = count,
            "bounced" => totals.bounced = count,
            _ => {}
        }
    }
    Ok(totals)
}

pub async fn details(message: MailMessage) -> laravel::Result<MessagePage> {
    let content = queries::content(&message).await?;
    let private = content.as_ref().is_some_and(Content::is_private);
    let stored = if !private && content.as_ref().is_some_and(|c| !c.attachments.is_empty()) {
        queries::attachments(&message).await?
    } else {
        Default::default()
    };
    let can_fetch = queries::can_fetch(&message).await?;
    let can_resend = content.as_ref().is_some_and(|body| {
        body.can_resend(&message) && body.attachments.iter().all(|file| stored.contains_key(&file.id))
    });
    let timeline = MailEvent::query()
        .filter(MailEvent::message_id.eq(message.id))
        .order_by(MailEvent::occurred_at.desc())
        .order_by(MailEvent::id.desc())
        .get()
        .await?;
    let mut events = Vec::with_capacity(timeline.len());
    for event in timeline {
        let detail = if !private && matches!(event.kind, Status::Failed | Status::Suppressed | Status::Bounced) {
            event.decode()?.0
        } else {
            None
        };
        events.push(Event {
            id: event.id,
            kind: event.kind.into(),
            occurred_at: event.occurred_at,
            detail,
        });
    }
    Ok(MessagePage {
        external_id: message.provider_id().map(str::to_owned),
        transport_id: message.transport_id.clone(),
        provider: message.provider.clone(),
        events,
        private,
        content: content
            .filter(|_| !private)
            .map(|content| super::data::Body::new(content, &stored)),
        can_resend,
        can_fetch,
        message: message.into(),
        mailer: laravel::config().mail.default.clone(),
    })
}

pub async fn recipients(search: &str) -> laravel::Result<Vec<super::data::Recipient>> {
    let search = search.trim();
    if search.chars().count() < 2 {
        return Ok(Vec::new());
    }
    db::table("users")
        .select(["name", "email"])
        .filter(col("name").contains(search) | col("email").contains(search))
        .order_by("name")
        .order_by("id")
        .limit(8)
        .get()
        .await
}

pub fn templates(
    catalog: &notifications::mail::templates::Catalog,
    requested: Option<&str>,
    recipient: String,
) -> laravel::Result<Option<super::data::TemplatesPage>> {
    use super::data::{Preview, TemplateItem, TemplatesPage};

    let templates = catalog.discover()?;
    let Some(selected) = templates
        .iter()
        .find(|template| requested.is_none_or(|name| name == template.name))
    else {
        return Ok(None);
    };
    let preview = selected.inspect().ok().map(|inspection| {
        let mail = inspection.email;
        Preview {
            to: mail.to().iter().map(ToString::to_string).collect(),
            cc: mail.cc().iter().map(ToString::to_string).collect(),
            bcc: mail.bcc().iter().map(ToString::to_string).collect(),
            reply_to: mail.reply_to().iter().map(ToString::to_string).collect(),
            variables: inspection.variables,
            globals: inspection.globals,
            subject: mail.subject().to_owned(),
            sender: mail.from().to_string(),
            html: mail.html().map(str::to_owned),
            text: mail.text().map(str::to_owned),
        }
    });
    Ok(Some(TemplatesPage {
        recipient,
        mailer: laravel::config().mail.default.clone(),
        selected: selected.name.clone(),
        unresolved: if preview.is_none() {
            selected.input_names().unwrap_or_default()
        } else {
            Vec::new()
        },
        templates: templates
            .into_iter()
            .map(|template| TemplateItem {
                name: template.name,
                title: template.title,
            })
            .collect(),
        preview,
    }))
}

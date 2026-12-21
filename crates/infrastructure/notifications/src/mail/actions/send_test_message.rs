use laravel::mail::{self, Message};
use laravel::view::{data, view};

use crate::mail::TestMessage;

pub async fn send_test_message(input: TestMessage) -> laravel::Result<()> {
    let mut message = Message::new()
        .subject(&input.subject)
        .view(view(
            "better-mail::mail.test-message",
            data! { subject => input.subject, body => input.body },
        ))
        .tag("better_mail", "test");
    if let Some(file) = input.attachment {
        message = message.attach(file);
    }
    mail::to(input.recipient).queue(message).await?;
    Ok(())
}

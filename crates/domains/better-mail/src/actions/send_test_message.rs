use laravel::mail::{self, Message};

use crate::TestMessage;

pub async fn send_test_message(input: TestMessage) -> laravel::Result<()> {
    let mut message = Message::new()
        .subject(input.subject)
        .text(input.body)
        .tag("better_mail", "test");
    if let Some(file) = input.attachment {
        message = message.attach(file);
    }
    mail::to(input.recipient).queue(message).await?;
    Ok(())
}

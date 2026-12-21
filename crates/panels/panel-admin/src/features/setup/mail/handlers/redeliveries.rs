use laravel::prelude::*;
use notifications::mail::{MailMessage, actions};

use super::super::requests::CreateRedelivery;
use super::messages;

pub async fn store(message: MailMessage, Valid(input): Valid<CreateRedelivery>) -> laravel::Result<Redirect> {
    actions::resend_message(&message, &input.recipient).await?;
    Ok(redirect!(messages::show, &message).with("status", "Reenvio adicionado à fila."))
}

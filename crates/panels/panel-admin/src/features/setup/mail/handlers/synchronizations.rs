use laravel::prelude::*;
use notifications::mail::{MailMessage, jobs::SyncMessage};

use super::super::requests::RequestSynchronization;
use super::messages;

pub async fn store(message: MailMessage, Valid(_): Valid<RequestSynchronization>) -> laravel::Result<Redirect> {
    SyncMessage { message_id: message.id }.dispatch().await?;
    Ok(redirect!(messages::show, &message).with("status", "Sincronização solicitada. Atualize a página em instantes."))
}

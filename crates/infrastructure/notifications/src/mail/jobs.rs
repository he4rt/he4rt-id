use laravel::queue::{Attempt, Queueable, job};

use crate::mail::actions;

#[derive(Queueable)]
pub struct SyncMessage {
    pub message_id: u64,
}

#[job(name = "better_mail.sync_message", unique_for = 30.minutes(), tries = 5, backoff = [10.seconds(), 1.minutes(), 5.minutes()], timeout = 60.seconds())]
impl SyncMessage {
    fn unique_id(&self) -> u64 {
        self.message_id
    }

    pub async fn handle(self, attempt: &Attempt) -> laravel::Result<()> {
        match actions::sync_message(self.message_id).await {
            Err(error)
                if error
                    .downcast_ref::<crate::mail::contracts::ProviderRefusal>()
                    .is_some() =>
            {
                attempt.fail(error);
                Ok(())
            }
            result => result,
        }
    }
}

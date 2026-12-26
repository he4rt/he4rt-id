mod archive_attachments;
mod identity_admin;
use laravel::config::Section;
use laravel::schedule::{self, Schedule};

#[derive(Clone, Section)]
struct Archive {
    #[env("MAIL_RETENTION_DAYS", default = 0)]
    days: u16,
}

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.call(prune_mail).daily();
    schedule.call(identity_mcp::prune).daily();
    schedule.command("auth:prune-tokens").daily();
}

async fn prune_mail(config: Section<Archive>) -> laravel::Result<()> {
    notifications::mail::actions::prune_archive(config.days).await
}

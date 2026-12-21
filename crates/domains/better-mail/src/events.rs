use laravel::event::Event;
use laravel::queue::Queueable;

#[derive(Event, Queueable)]
pub struct MessageArchived {
    pub message_id: u64,
}

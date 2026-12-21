use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::features::setup::mail::handlers::{
    attachments, messages, recipients, redeliveries, synchronizations, template_tests, templates, test_messages,
};

pub fn routes(route: &mut Router) {
    route.get("/setup/mail", messages::index);
    route.get("/setup/mail/templates", templates::index);
    route.get("/setup/mail/recipients", recipients::index);
    route
        .post("/setup/mail/templates/tests", template_tests::store)
        .middleware(Throttle::per_minute(5).bucket("mail-test"));
    route.get("/setup/mail/test", test_messages::create);
    route
        .post("/setup/mail/test", test_messages::store)
        .middleware(Throttle::per_minute(5).bucket("mail-test"));
    route.get("/setup/mail/{mail_message}", messages::show);
    route.get("/setup/mail/{mail_message}/attachments/{file}", attachments::show);
    route
        .post("/setup/mail/{mail_message}/redeliveries", redeliveries::store)
        .middleware(Throttle::per_minute(10).bucket("mail-redeliver"));
    route
        .post("/setup/mail/{mail_message}/synchronizations", synchronizations::store)
        .middleware(Throttle::per_minute(10).bucket("mail-sync"));
}

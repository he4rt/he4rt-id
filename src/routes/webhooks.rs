use integration_resend::webhook::{self, Rejection};
use laravel::prelude::*;
use notifications::mail::actions;

pub fn routes(route: &mut Router) {
    route.post("/webhooks/resend", store);
}

async fn store(request: Request) -> laravel::Result<StatusCode> {
    let Some(body) = request.content() else {
        return Ok(StatusCode::BAD_REQUEST);
    };
    match webhook::verify(request.headers(), body) {
        Err(Rejection::Disabled) => return Ok(StatusCode::SERVICE_UNAVAILABLE),
        Err(Rejection::Unauthorized) => return Ok(StatusCode::UNAUTHORIZED),
        Err(Rejection::InvalidPayload) => return Ok(StatusCode::BAD_REQUEST),
        Ok(Some(event)) if accounts::identity::enabled() => actions::archive_tracked_event(event).await?,
        Ok(Some(event)) => actions::archive_event(event).await?,
        Ok(None) => {}
    }
    Ok(StatusCode::NO_CONTENT)
}

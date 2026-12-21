use crate::data::{File, Files};
use laravel::http::client;
use laravel::time::ToSpan;
use notifications::mail::{Direction, contracts::ProviderRefusal};
use serde::de::DeserializeOwned;

pub struct Resend {
    key: String,
}

pub(crate) fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 255 && id.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_')
}

pub(crate) fn path(direction: Direction, id: &str) -> laravel::Result<String> {
    if !valid_id(id) {
        return Err(laravel::Error::msg("invalid mail identifier"));
    }
    Ok(match direction {
        Direction::Inbound => format!("/emails/receiving/{id}"),
        Direction::Outbound => format!("/emails/{id}"),
    })
}

impl Resend {
    pub fn new(key: &str) -> Self {
        Self { key: key.to_owned() }
    }

    pub(crate) fn has_key(&self) -> bool {
        !self.key.is_empty()
    }

    pub(crate) async fn get<T: DeserializeOwned>(&self, path: &str) -> laravel::Result<T> {
        if self.key.is_empty() {
            return Err(ProviderRefusal.into());
        }
        let response = client::get(format!("https://api.resend.com{path}"))
            .token(&self.key)
            .timeout(10.seconds())
            .await
            .map_err(|_| laravel::Error::msg("Resend request failed"))?;
        if matches!(response.status().as_u16(), 400 | 401 | 403 | 410 | 422) {
            return Err(ProviderRefusal.into());
        }
        if !response.successful() {
            return Err(laravel::Error::msg(format!(
                "Resend returned status {}",
                response.status()
            )));
        }
        response
            .json()
            .map_err(|_| laravel::Error::msg("invalid Resend response"))
    }

    pub(crate) async fn attachments(&self, email_path: &str) -> laravel::Result<Vec<File>> {
        let mut path = format!("{email_path}/attachments");
        let mut files = Vec::new();
        loop {
            let page: Files = self.get(&path).await?;
            if page.has_more {
                let last = page
                    .data
                    .last()
                    .filter(|file| valid_id(&file.id))
                    .ok_or_else(|| laravel::Error::msg("invalid attachment cursor"))?;
                let next = format!("{email_path}/attachments?after={}", last.id);
                if path == next {
                    return Err(laravel::Error::msg("repeated attachment cursor"));
                }
                path = next;
            }
            files.extend(page.data);
            if !page.has_more {
                return Ok(files);
            }
        }
    }
}

pub(crate) async fn download(url: &str, size: u64) -> laravel::Result<Vec<u8>> {
    use laravel::http::client::reqwest;
    use laravel::stream::TryStreamExt;

    let location = reqwest::Url::parse(url).map_err(|_| laravel::Error::msg("invalid attachment location"))?;
    if location.scheme() != "https"
        || !matches!(
            location.host_str(),
            Some("cdn.resend.app" | "outbound-cdn.resend.com" | "inbound-cdn.resend.com")
        )
        || location.port().is_some()
        || !location.username().is_empty()
        || location.password().is_some()
    {
        return Err(laravel::Error::msg("untrusted attachment location"));
    }
    // The signed URL is the only credential for this host. Keep it out of queue errors.
    let mut chunks = client::Client::new()
        .configure_transport(|transport| transport.redirect(reqwest::redirect::Policy::none()))
        .get(url)
        .timeout(20.seconds())
        .ensure_successful()
        .stream()
        .await
        .map_err(|_| laravel::Error::msg("attachment download failed"))?
        .chunks();
    let mut bytes = Vec::new();
    while let Some(chunk) = chunks
        .try_next()
        .await
        .map_err(|_| laravel::Error::msg("attachment transfer interrupted"))?
    {
        if bytes.len().saturating_add(chunk.len()) as u64 > size {
            return Err(laravel::Error::msg("attachment exceeded declared size"));
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

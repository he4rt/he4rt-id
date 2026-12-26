//! The product behind a request and who is signed in to it. Independent of the ID's own session.
use laravel::cookie::{Cookie, SameSite};
use laravel::prelude::*;
use products::Member;

pub struct Visit {
    pub product: identity::products::Product,
    pub key: Option<String>,
    pub member: Option<Member>,
}

impl Visit {
    pub async fn resolve(request: &Request) -> laravel::Result<Self> {
        let id = request.path().trim_start_matches('/').split('/').next();
        let product = id.and_then(identity::products::find).or_abort(404)?;
        let key = request.cookie(&session_cookie(product.id));
        let mut member = None;
        if let Some(key) = &key
            && let Some(subject) = identity::products::session(&product, key).await?
        {
            member = Some(products::actions::enroll(product.id, &subject).await?);
        }
        Ok(Self { product, key, member })
    }

    pub fn redirect(&self) -> Redirect {
        Redirect::to(format!("/{}", self.product.id))
    }

    /// Explain on the product's page why a request did not go through.
    pub fn refuse(&self, notice: &str) -> Redirect {
        self.redirect().with_query([("notice", notice)])
    }
}

pub fn session_cookie(product: &str) -> String {
    format!("__Host-{product}")
}

pub fn cookie(name: String, value: String, seconds: i64) -> Cookie {
    Cookie::new(name, value)
        .secure(true)
        .http_only(true)
        .path("/")
        .same_site(SameSite::Lax)
        .max_age(seconds.seconds())
}

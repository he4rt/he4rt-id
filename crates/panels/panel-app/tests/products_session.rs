#[path = "common/identity.rs"]
mod common;

use accounts::User;
use common::{ISSUER, sign_in};
use laravel::testing::prelude::*;
use laravel::testing::{TestRequest, TestResponse};
use panel_app::PanelAppServiceProvider;
use serde_json::{Value, json};

fn starter() -> Application {
    app::testing::configure()
        .with_providers(|providers| {
            providers.add(PanelAppServiceProvider);
        })
        .create()
}

/// Keeps every cookie it receives. A test response only carries the cookies that it set itself.
struct Browser<'a> {
    app: &'a Application,
    visits: Vec<TestResponse>,
}

impl<'a> Browser<'a> {
    async fn signed_in(app: &'a Application, user: &User) -> Self {
        Self {
            app,
            visits: vec![sign_in(app, user).await],
        }
    }

    fn with_cookies(&self, request: TestRequest) -> TestRequest {
        self.visits.iter().fold(request, TestRequest::with_cookies_from)
    }

    async fn send(&mut self, request: TestRequest) -> &TestResponse {
        let response = self.with_cookies(request).await;
        self.visits.push(response);
        self.visits.last().unwrap()
    }

    async fn get(&mut self, url: &str) -> &TestResponse {
        self.send(self.app.get(url)).await
    }

    async fn put(&mut self, url: &str) -> &TestResponse {
        self.send(self.app.put(url)).await
    }

    /// Follow the whole journey from a product's button back to the product.
    async fn enter(&mut self, url: &str) -> &TestResponse {
        self.send(self.app.get(url).follow_redirects()).await
    }

    /// Start a sign-in and stop before the callback.
    async fn reach_callback(&mut self, url: &str) -> String {
        let authorize = self.get(url).await.header("location").unwrap().replace(ISSUER, "");
        self.get(&authorize)
            .await
            .header("location")
            .unwrap()
            .replace(ISSUER, "")
    }

    async fn is_member(&mut self) -> bool {
        let page = self.get("/academy").await.assert_inertia();
        !page.prop("member").unwrap().is_null()
    }
}

#[laravel::test(app = starter)]
async fn the_starter_has_no_products(app: Application) {
    app.get("/academy").await.assert_not_found();
}

#[laravel::test(app = common::create)]
async fn visitors_see_the_program_but_change_nothing(app: Application) {
    for (url, product) in [("/academy", "academy"), ("/conf", "conf")] {
        let page = app.get(url).await;
        // A shared link shows the product and the card, without the parameters of a refusal.
        page.assert_head()
            .has("description")
            .link("canonical", &format!("{ISSUER}{url}"))
            .meta("og:image", &format!("{ISSUER}/social.png"));
        page.assert_inertia()
            .component("program/show")
            .equals("product", product)
            .equals("member", Value::Null)
            .equals("notice", Value::Null)
            .equals("demonstration", true);
        app.put(format!("{url}/selections/1")).await.assert_forbidden();
    }
    app.put("/academy/role").await.assert_forbidden();
    app.get("/academy/studio")
        .await
        .assert_redirect_to("/academy?notice=restricted");
    app.get("/conf/studio").await.assert_not_found();
    app.assert_database_count("product_members", 0).await;
}

#[laravel::test(app = common::create)]
async fn one_sign_in_opens_both_products_with_separate_data(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    browser
        .enter("/academy/login")
        .await
        .assert_inertia()
        .component("program/show")
        .equals("member.role", "student")
        .equals("member.selections", json!([]))
        .missing("member.subject");
    browser
        .enter("/conf/login")
        .await
        .assert_inertia()
        .equals("product", "conf")
        .equals("member.role", "attendee");

    browser
        .put("/academy/selections/2")
        .await
        .assert_redirect_to("/academy");
    browser.put("/academy/selections/4").await.assert_not_found();
    browser.put("/academy/role").await.assert_redirect_to("/academy");
    browser.put("/conf/role").await.assert_not_found();
    browser
        .get("/academy")
        .await
        .assert_inertia()
        .equals("member.role", "instructor")
        .equals("member.selections", json!([2]));
    browser
        .get("/academy/studio")
        .await
        .assert_inertia()
        .component("program/studio");
    browser
        .get("/conf")
        .await
        .assert_inertia()
        .equals("member.role", "attendee")
        .equals("member.selections", json!([]));
    browser.put("/academy/selections/2").await;
    browser
        .get("/academy")
        .await
        .assert_inertia()
        .equals("member.selections", json!([]));

    // Leaving one product keeps the other and the ID.
    browser
        .send(app.post("/academy/logout"))
        .await
        .assert_redirect_to("/academy")
        .assert_cookie_expired("__Host-academy");
    assert!(!browser.is_member().await);
    browser
        .get("/conf")
        .await
        .assert_inertia()
        .equals("member.role", "attendee");
    browser.get("/app").await.assert_ok();
    Ok(())
}

#[laravel::test(app = common::create)]
async fn leaving_a_product_ends_the_session_on_the_server(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    browser.enter("/academy/login").await;
    // Sent without storing the answer, so this browser still holds the old cookie.
    browser.with_cookies(app.post("/academy/logout")).await;
    assert!(!browser.is_member().await);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn only_the_browser_that_began_a_sign_in_finishes_it_once(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    let callback = browser.reach_callback("/academy/login").await;

    app.get(&callback)
        .await
        .assert_redirect_to("/academy?notice=invalid")
        .assert_cookie_missing("__Host-academy");
    browser
        .with_cookies(app.get(callback.replace("/academy/", "/conf/")))
        .await
        .assert_redirect_to("/conf?notice=invalid");
    browser
        .with_cookies(app.get(&callback))
        .await
        .assert_redirect_to("/academy")
        .assert_cookie_present("__Host-academy");
    // The attempt's cookie is replayed on purpose. The code itself is already spent.
    browser
        .with_cookies(app.get(&callback))
        .await
        .assert_redirect_to("/academy?notice=unavailable");
    Ok(())
}

#[laravel::test(app = common::create)]
async fn a_product_refuses_a_code_issued_to_another(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    let academy = browser.reach_callback("/academy/login").await;
    let conf = browser.reach_callback("/conf/login").await;
    let code = |callback: &str| {
        let url = url::Url::parse(ISSUER).unwrap().join(callback).unwrap();
        url.query_pairs().find(|(key, _)| key == "code").unwrap().1.into_owned()
    };
    browser
        .get(&conf.replace(&code(&conf), &code(&academy)))
        .await
        .assert_redirect_to("/conf?notice=unavailable");
    Ok(())
}

#[laravel::test(app = common::create)]
async fn a_product_reports_why_the_id_refused(app: Application) {
    let refused = app.get("/conf/login?prompt=none").follow_redirects().await;
    refused.assert_inertia().equals("member", Value::Null).equals(
        "notice",
        "Sua sessão do He4rt ID terminou. Entre novamente para continuar.",
    );
}

#[laravel::test(app = common::create)]
async fn another_account_never_replaces_the_member_signed_in(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let other = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    browser.enter("/academy/login").await;
    browser.send(app.post("/app/logout")).await.assert_guest();
    browser
        .send(
            app.post("/login")
                .form([("email", other.email.as_str()), ("password", "password")]),
        )
        .await;
    let callback = browser.reach_callback("/academy/login").await;
    browser
        .get(&callback)
        .await
        .assert_redirect_to("/academy?notice=mismatch");
    Ok(())
}

#[laravel::test(app = common::create)]
async fn removing_a_device_ends_only_its_product_sessions(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut laptop = Browser::signed_in(&app, &user).await;
    laptop.enter("/academy/login").await;
    let mut phone = Browser::signed_in(&app, &user).await;
    phone.enter("/academy/login").await;
    let page = laptop.get("/app/account/security").await.assert_inertia();
    let devices = page.prop("devices").unwrap().as_array().unwrap();
    let device = devices.iter().find(|device| device["current"] == false).unwrap();
    let url = format!("/app/account/sessions/{}", device["handle"].as_str().unwrap());
    laptop.send(app.delete(url).json(json!({}))).await.assert_redirect();
    assert!(!phone.is_member().await);
    assert!(laptop.is_member().await);
    Ok(())
}

#[laravel::test(app = common::create)]
async fn suspension_and_age_end_a_product_session(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let user = User::factory().create().await?;
    let mut browser = Browser::signed_in(&app, &user).await;
    browser.enter("/academy/login").await;
    assert!(browser.is_member().await);
    accounts::actions::set_suspension(&admin, &user, true).await?;
    // Kept aside: the first refusal also drops the cookie.
    browser
        .with_cookies(app.get("/academy"))
        .await
        .assert_inertia()
        .equals("member", Value::Null);
    accounts::actions::set_suspension(&admin, &user, false).await?;
    assert!(!browser.is_member().await);

    let mut browser = Browser::signed_in(&app, &user).await;
    browser.enter("/academy/login").await;
    app.travel(119.minutes());
    assert!(browser.is_member().await);
    app.travel(1.minutes());
    assert!(!browser.is_member().await);
    Ok(())
}

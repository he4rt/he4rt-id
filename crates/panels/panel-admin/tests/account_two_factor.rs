mod common;

use accounts::{User, flags};
use common::create;
use laravel::feature;
use laravel::testing::prelude::*;

#[laravel::test(app = create)]
async fn the_global_gate_also_protects_admin_pages_and_mutations(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    feature::fake(flags::two_factor, true);
    app.get("/admin")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/app/two-factor");
    app.post("/admin/setup/feature-flags")
        .acting_as(&admin)
        .form([("name", "accounts.two_factor"), ("operation", "deactivate")])
        .await
        .assert_redirect_to("/app/two-factor");
    app.assert_database_count("flag_changes", 0).await;
    app.get("/admin")
        .acting_as(&admin)
        .with_session(json!({(flags::VERIFIED_USER): admin.id}))
        .await
        .assert_ok();
    Ok(())
}

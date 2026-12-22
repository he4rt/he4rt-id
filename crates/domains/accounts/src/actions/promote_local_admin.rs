pub async fn promote_local_admin(email: &str) -> laravel::Result<bool> {
    super::local_admin::set_local_admin(email, true).await
}

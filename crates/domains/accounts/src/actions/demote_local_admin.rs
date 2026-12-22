pub async fn demote_local_admin(email: &str) -> laravel::Result<Option<u64>> {
    super::local_admin::set_local_admin(email, false).await
}

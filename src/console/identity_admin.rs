use laravel::console::{Console, command};

/// Change administrator privileges in the isolated identity lab and revoke existing sessions.
#[command("identity:admin")]
pub async fn identity_admin(email: String, #[arg(long)] remove: bool, console: &mut Console) -> laravel::Result<()> {
    if !::identity_admin::actions::set_local_privileges(&email, !remove).await? {
        return Err(laravel::Error::msg(
            "Conta não localizada, inativa ou sem alteração de privilégio.",
        ));
    }
    console.success("Acesso atualizado. Entre novamente.");
    Ok(())
}

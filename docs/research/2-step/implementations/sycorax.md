# HOST · onde a autenticação precisa continuar

[Inventário e revisão](../repositories.md) · [Critérios](../../1-step/requirements-matrix.md)

Constatações por inspeção do starter `8c6790c`. Os links relativos apontam para a árvore nesta branch. Use `git show 8c6790c:<caminho>` para consultar a linha de base. A mesma adaptação é necessária para os três caminhos de protocolo.

| Fronteira | Código observado | Consequência |
| --- | --- | --- |
| Cadastro · REQ-001 | [registrations::store](../../../../crates/panels/panel-app/src/features/account/auth/handlers/registrations.rs#L21) cria usuário, autentica, avalia segundo fator e envia a teams::create. `git blame` identifica a decisão de equipe em `06476487`. | Fazer o destino depender de uma tentativa interna ou da central. A conta já existe antes da equipe. |
| Senha e MFA · REQ-002 | [sessions::store](../../../../crates/panels/panel-app/src/features/account/auth/handlers/sessions.rs#L20) usa intended. [two_factor::complete](../../../../crates/panels/panel-app/src/shared/two_factor.rs#L92) regenera a sessão e devolve /app. A mudança `3d7709d` introduziu o controle adicional. | Uma simples URL de retorno se perde e duas abas competem pela mesma continuação. Guardar contexto separado por tentativa e exigir prova concluída para a mesma conta. |
| Middleware | [Rotas](../../../../crates/panels/panel-app/src/routes/mod.rs#L21) e [require_verification](../../../../crates/panels/panel-app/src/shared/two_factor.rs#L124) controlam segundo fator antes do grupo restrito à equipe. | Colocar a continuação autenticada ao lado de conta, fora de require_team. Distinguir o caso silencioso antes que o middleware mande abrir login. |
| Atributos · REQ-015 | [User](../../../../crates/domains/accounts/src/models/user.rs#L7) tem email_verified_at e is_admin. [Rotas de autenticação](../../../../crates/panels/panel-app/src/routes/account/auth.rs) não demonstram verificação de e-mail. | Não inferir posse do endereço pela sessão ou factory. Projetar só o sujeito opaco e os atributos permitidos. Nunca serializar o modelo inteiro. |
| Origem e passkeys | [webauthn](../../../../crates/domains/accounts/src/passkeys.rs#L29) deriva origem e RP ID de config.app.url. | Definir origem antes de cadastrar passkeys reais. Isolar homologação. |
| Fronteira HTTP | [src/app.rs](../../../../src/app.rs#L22) registra guard, descoberta de páginas e rotas sem grupo para webhooks. [Exemplo de registro](../../../../src/routes/webhooks.rs#L5). | Separar sessão web e CSRF de login/consentimento das respostas de protocolo sem redirecionamentos de formulário. Validar autenticação do cliente e limitar solicitações no token endpoint. |

A documentação instalada em `laravel-rust-0.4.0/docs/routing.md`, linhas 79–99, diferencia os grupos web e api de `routing.routes`. Localize-a com `node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs`. No adaptador HTTP, verificar parâmetros repetidos antes de reduzir a um mapa. Conservar a string original do retorno e traduzir erros na camada correta.

Os [testes de conta](../../../../crates/panels/panel-app/tests/account_auth.rs) e [segundo fator](../../../../crates/panels/panel-app/tests/account_two_factor.rs#L240) protegem comportamentos existentes. Verificar a troca entre produtos e o retorno pós-MFA em testes adicionais. Esses arquivos não demonstram SSO entre clientes OIDC.

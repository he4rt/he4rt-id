# Laravel Rust Starter

Aplicação em português com Laravel para Rust, Inertia, React, TypeScript, Tailwind e HeroUI. Inclui acesso por e-mail e senha, recuperação de conta e painéis de usuário e administração.

## Começar

Use Rust 1.99 ou superior e Node.js 22.18+, 24.11+ ou 26+ com npm. Na raiz de uma cópia nova, use os comandos abaixo.

```sh
npm run setup
npm run dev
```

O primeiro comando instala as dependências pelo lockfile, cria `.env` se necessário, gera a chave se estiver em branco e aplica as migrações pendentes. Mantém a chave e as contas existentes. O segundo inicia o servidor, a fila e o Vite com recarga automática.

Abra [localhost:8000](http://localhost:8000) e crie uma conta. Para trocar a porta, ajuste `SERVER_PORT` e `APP_URL` juntos. O banco SQLite fica em `storage/app/database.sqlite`. Cada aplicação deve ter sua própria chave e banco.

## Acesso

| Caminho | Quem acessa | Função |
| --- | --- | --- |
| `/` | Todos | Entrada e atalho para o painel |
| `/login` e `/register` | Visitantes | Iniciar sessão e criar conta |
| `/forgot-password` e `/reset-password/{token}` | Visitantes | Solicitar um link e redefinir a senha |
| `/app` | Usuários autenticados | Resumo da conta e atalhos |
| `/app/account/profile` | Usuários autenticados | Editar nome e e-mail com a senha atual |
| `/app/account/security` | Usuários autenticados | Alterar a senha e encerrar as outras sessões |
| `POST /app/logout` | Usuários autenticados | Sair |
| `/admin` | Administradores | Total de contas cadastradas |
| `/admin/setup/feature-flags` | Administradores | Gerenciar flags globais e por usuário e consultar o histórico |
| `/up` | Todos | Verificar se a aplicação responde |

Quem tenta abrir uma página protegida volta a ela depois do login. Usuários já autenticados que abrem as telas de acesso seguem para `/app`.

### Recuperação de senha

Com `MAIL_MAILER=log`, o worker mostra o link no terminal. Para rodar sem worker em desenvolvimento, use `QUEUE_CONNECTION=sync`. Para enviar e-mails de verdade, configure um transporte como `MAIL_MAILER=resend`, defina `RESEND_API_KEY` e `MAIL_FROM_ADDRESS` e confira a URL pública em `APP_URL`. Em produção, use HTTPS, `APP_ENV=production`, `APP_DEBUG=false` e mantenha os segredos fora do Git.

### Primeiro administrador

O cadastro público cria usuários comuns. No SQLite local, confira o ID da sua conta e use-o na segunda instrução. Substitua o ID de exemplo pelo conferido.

```sh
sqlite3 storage/app/database.sqlite 'SELECT id, email FROM users;'
sqlite3 storage/app/database.sqlite 'UPDATE users SET is_admin = 1 WHERE id = 42;'
```

Atualize o painel para ver o link de administração. Para revogar a permissão, altere o valor para `0`. O middleware de `/admin` consulta `UserPolicy::access_admin` em cada requisição.

## Organização do workspace

| Caminho | Responsabilidade |
| --- | --- |
| `src/` | Configuração do Laravel, autenticação, comandos e rotas externas aos painéis |
| `database/` | Migrações, seeders e schema de toda a aplicação |
| `crates/domains/accounts/` | Usuário, factory, política de acesso e ações de conta |
| `crates/domains/feature-flags/` | Alteração de flags e histórico administrativo |
| `crates/panels/panel-app/` | Entrada pública, autenticação e painel do usuário |
| `crates/panels/panel-admin/` | Administração e configurações |
| `crates/server/` | Binário que registra os painéis habilitados |
| `resources/` | CSS e componentes React compartilhados |

Cada painel consome os domínios diretamente. Ao incluir o primeiro provedor externo, crie `crates/integrations/integration-<provedor>/` e acrescente `crates/integrations/*` a `members` e `default-members` no `Cargo.toml` da raiz. Veja as [regras de integração](.ai/rules/integrations.md).

### Feature flags

Em uma instalação existente, rode `cargo laravel migrate` antes de abrir a nova versão. A administração usa `FEATURE_STORE=database` na conexão padrão para gravar a mudança e o histórico na mesma transação.

Abra **Administração → Gerenciar feature flags**. O painel lista as definições compiladas no binário. Para mudar uma flag individual, busque a conta pelo ID ou pelo e-mail completo.

| Flag | Escopo | Padrão | Efeito |
| --- | --- | --- | --- |
| `accounts.registration` | Global | Ativa | Ao desativar, os links de cadastro somem e as requisições GET e POST para `/register` retornam 404 para visitantes. O login continua disponível. |
| `panel_app.compact_dashboard` | Usuário | Inativa | Ao ativar, a conta selecionada vê uma versão compacta de `/app`. |

A primeira avaliação grava o resultado. **Restaurar padrão** apaga o valor daquele escopo e a próxima avaliação executa a definição de novo. Consultar a conta no admin preserva essa escolha. O histórico mostra as 25 alterações administrativas mais recentes, sem o conteúdo das variantes.

Para adicionar uma flag, declare-a em `src/flags.rs` do domínio ou painel responsável. Siga as [regras de feature flags](.ai/rules/feature-flags.md) e os [exemplos do Laravel para Rust](https://laravel.com/rust/docs/feature-flags).

## Adaptar a um novo produto

- Altere `APP_NAME` no `.env` e no `.env.example` do novo projeto. Esse nome alimenta a interface, os títulos de página e o remetente padrão.
- Personalize o tema em `resources/css/app.css`, a marca em `crates/panels/panel-app/resources/js/components/app-name.tsx`, a ilustração em `layers-art.tsx` e o ícone em `public/favicon.svg`.
- Troque a entrada pública em `crates/panels/panel-app/resources/js/features/landing/pages/index.tsx`. O menu autenticado fica em `layouts/panel-layout.tsx` e os caminhos compartilhados em `lib/urls.ts` do mesmo painel.
- Adicione páginas privadas ao grupo `/app` em `crates/panels/panel-app/src/routes/mod.rs`. Use `account/profile` como exemplo de rota, formulário, handler e teste.
- Para novos domínios, integrações e painéis, siga a [arquitetura do workspace](.ai/rules/architecture.md).
- Para renomear o pacote e o binário, atualize `Cargo.toml`, `crates/server/Cargo.toml` e `package.json`, mantendo `[lib] name = "app"`. Rode `cargo check` e `npm install --package-lock-only` para atualizar os lockfiles.

### PostgreSQL opcional

Para usar PostgreSQL em desenvolvimento, acrescente `default = ["postgres"]` à seção `[features]` do `Cargo.toml` da raiz. Configure `DB_CONNECTION=postgres` e `DATABASE_URL` com a URL de um banco vazio antes de rodar `npm run setup`. A migração cria as tabelas no destino. Para levar dados existentes, faça a transferência separadamente.

## Verificação

```sh
cargo laravel route:list
cargo fmt --all --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
npm run types:check
npm run check
npm run build:ssr
```

Os testes usam SQLite em memória. Para servir o frontend compilado sem Vite, execute `npm run build` e depois `cargo laravel serve`. Se a fila estiver no banco, rode também `cargo laravel queue:work` em outro terminal.

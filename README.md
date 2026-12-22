# Laravel Rust Starter

Aplicação em português com Laravel para Rust, Inertia, React, TypeScript, Tailwind e HeroUI. Inclui acesso por e-mail e senha, recuperação de conta e painéis de usuário e administração.

## He4rt ID local

[Plano de evolução do He4rt ID](docs/research/4-step/roadmap.md) · [Revisões de experiência e operação](docs/research/4-step/review-rounds.md)

Siga o [guia do He4rt ID](apps/id/README.md) para [instalar em outra máquina](apps/id/README.md#instalar-em-outra-máquina), [testar o login único entre Academy e Conf](apps/id/README.md#testar-o-login-único) e [conectar um projeto independente](apps/id/README.md#criar-um-projeto-independente). O guia inclui um backend Node executável e o contrato OpenID Connect para outras linguagens.

O piloto usa [Minha conta](apps/id/README.md#minha-conta), [Developers](apps/id/README.md#2-cadastrar-o-cliente-no-developers) e [He4rt Admin](apps/id/README.md#he4rt-admin) nos painéis Rust. A promoção é feita com `./scripts/he4rt-id admin operadora@example.test` para uma conta de teste já criada. Entre de novo após conceder acesso. As instruções de SQLite na seção do starter se aplicam ao banco do starter.

Para reproduzir os testes locais só com senha, após preparar os certificados, execute na raiz do projeto.

```bash
./scripts/he4rt-id 2fa off
./scripts/he4rt-id up
./scripts/he4rt-id test
```

Use apenas contas fictícias. O ID tem banco, configuração e processo de inicialização próprios. As instruções seguintes são para o starter convencional.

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
| `/app` | Membros de uma equipe | Resumo e atalhos da equipe ativa |
| `/app/teams/create` | Usuários autenticados | Criar a primeira equipe ou outra equipe |
| `/app/teams/{team}` | Membros da equipe ativa | Identidade, participantes e gestão da equipe |
| `/app/two-factor` | Usuários com sessão | Cadastrar ou verificar os fatores de acesso |
| `/app/account/profile` | Usuários autenticados | Editar nome e e-mail com a senha atual |
| `/app/account/security` | Usuários autenticados | Alterar a senha e encerrar as outras sessões |
| `POST /app/logout` | Usuários autenticados | Sair |
| `/admin` | Administradores | Total de contas cadastradas |
| `/admin/teams` | Administradores | Buscar e criar equipes, administrar membros, transferir a propriedade e excluir equipes |
| `/admin/setup/feature-flags` | Administradores | Gerenciar flags globais, por equipe e por usuário e consultar o histórico |
| `/admin/setup/mail/templates` | Administradores | Prévia dos modelos, variáveis, envelope, texto, HTML e envio de teste |
| `/admin/setup/mail` | Administradores | Consultar e-mails, anexos e entregas, enviar testes e reenviar cópias |
| `POST /webhooks/resend` | Resend com assinatura válida | Registrar eventos de e-mail |
| `/up` | Todos | Verificar se a aplicação responde |

O login com senha retoma a página solicitada quando não há etapas pendentes. Após a verificação, o painel abre em `/app`. Usuários já autenticados que abrem as telas de acesso seguem para `/app`.

### Equipes

Depois do cadastro e da verificação de acesso, quem ainda não pertence a uma equipe escolhe nome, identificador único e uma das seis cores. A primeira equipe abre o painel. O seletor no menu permite alternar entre equipes e criar outras. A seleção vale para a sessão atual. Ao perder o acesso, a conta segue para outra equipe disponível ou para a criação da primeira equipe.

Em **Equipe**, o proprietário edita os dados, adiciona contas existentes por e-mail com acesso imediato, remove membros, transfere a propriedade para outro membro ou exclui a equipe. A transferência mantém o antigo proprietário como membro. Participantes podem sair. A exclusão da equipe mantém as contas. Para excluir uma conta proprietária, transfira ou exclua suas equipes primeiro.

O admin global abre **Administração → Equipes** para buscar pelo nome, identificador ou e-mail do proprietário. Pode criar equipes para outras contas e administrar todas as equipes. Essa permissão não adiciona o administrador às equipes no painel do usuário.

Para adicionar uma página de equipe, siga o grupo com `require_team` em `panel-app/src/routes`. Resolva a equipe com `teams::queries::current`, confira a política do recurso e filtre leituras e alterações pelo ID da equipe. Inclua esse ID nas chaves de cache. Perfil, segurança e credenciais pertencem à conta e continuam disponíveis sem equipe.

### Passkeys e verificação em duas etapas

Em Segurança, cadastre uma chave de acesso com biometria, PIN ou uma YubiKey compatível com WebAuthn e verificação do usuário. Para entrar sem senha, preencha o e-mail em `/login` e escolha a chave de acesso. Use HTTPS em produção. Para desenvolvimento, abra o mesmo endereço de `APP_URL`, como `http://localhost:8000`. Use o nome `localhost` em vez do IP. Mantenha sessões no servidor e as tabelas de cache migradas.

A flag global `accounts.two_factor` começa desligada. Ao ativá-la, o acesso com senha exige uma chave cadastrada ou o código de seis dígitos do aplicativo autenticador. O primeiro acesso sem método leva à configuração. Uma chave com verificação do usuário já satisfaz a etapa. Desligar a flag mantém os cadastros e libera o acesso com senha nos dois painéis.

Cada conta aceita uma chave e um autenticador. Para cadastrar o segundo método, valide o primeiro novamente se a prova tiver mais de dez minutos. Com a flag desligada, a senha recente permite cadastrar a primeira chave. Guarde uma alternativa de acesso. Redefinir a senha preserva os fatores e ainda não há códigos de recuperação.

O navegador só fica confiável por escolha do usuário. `TWO_FACTOR_REMEMBER_DAYS` define o prazo de 1 a 400 dias, com padrão de 30. O cookie criptografado e HttpOnly vale para aquela conta após a senha e permanece ao sair. A troca de senha ou de método invalida essa confiança.

### Recuperação de senha

Com `MAIL_MAILER=log`, o worker mostra o link no terminal. Para rodar sem worker em desenvolvimento, use `QUEUE_CONNECTION=sync`. Para enviar e-mails de verdade, configure um transporte como `MAIL_MAILER=resend`, defina `RESEND_API_KEY` e `MAIL_FROM_ADDRESS` e confira a URL pública em `APP_URL`. Em produção, use HTTPS, `APP_ENV=production`, `APP_DEBUG=false` e mantenha os segredos fora do Git.

### Better Mail

O histórico é global para a conta do provedor. O [Better Mail](https://github.com/basementdevs/filament-better-mail) inspirou o registro de envios. O webhook assinado registra entradas e envios, inclusive de outros clientes da mesma conta. Escolha o transporte de saída de acordo com o ambiente.

| `MAIL_MAILER` | Comportamento |
| --- | --- |
| `log` | Registra localmente para desenvolvimento, sem envio externo. |
| `resend` | Usa o transporte nativo e inicia o arquivo no primeiro webhook. |
| `better-mail` | Guarda o envio da aplicação e os anexos locais antes da chamada ao Resend. Registra o aceite ou a recusa mesmo sem webhook. |

O transporte `better-mail` reserva as tags `mail_id` e `app_env` e reutiliza o identificador do Laravel nas tentativas de envio. Eventos rastreados de outro ambiente são ignorados. Mantenha o webhook para receber os eventos de entrega e obter o conteúdo de modelos hospedados ou mensagens com anexos por URL. Outros provedores podem usar `notifications::mail::TrackingTransport` com um transporte idempotente que retorne um identificador estável. O módulo trata `ProviderRefusal` como recusa definitiva.

1. Rode `cargo laravel migrate` e mantenha a `APP_KEY` estável para ler os dados criptografados.
2. Defina `RESEND_API_KEY` com acesso de leitura ao conteúdo e aos anexos. Para rastrear desde o envio, configure `MAIL_MAILER=better-mail` e um `MAIL_FROM_ADDRESS` de domínio verificado.
3. No Resend, registre `https://seu-dominio/webhooks/resend` para [todos os eventos de e-mail](https://resend.com/docs/webhooks/event-types). Salve o segredo de assinatura em `RESEND_WEBHOOK_SECRET`. Sem ele a rota retorna 503. Para receber mensagens, configure também o [domínio de entrada e os registros MX](https://resend.com/docs/dashboard/receiving/introduction).
4. Reinicie a aplicação e rode `cargo laravel queue:work` com `QUEUE_CONNECTION=database`. Após gravar o evento, o job `better_mail.sync_message` busca [a mensagem recebida](https://resend.com/docs/dashboard/receiving/get-email-content) ou [o envio](https://resend.com/docs/api-reference/emails/retrieve-email). A fila leva apenas o identificador local. A sincronização salva o conteúdo e baixa os anexos com até cinco tentativas em falhas transitórias. Confira `cargo laravel queue:failed` se o conteúdo ficar pendente.

Cada `svix-id` identifica uma entrega do webhook. O par provedor e identificador do e-mail identifica a mensagem. Eventos atrasados entram no histórico. O arquivo mantém remetente, destinatários principais, assunto, identificadores, datas e estado pesquisáveis. O payload original e o conteúdo completo ficam criptografados. Cada arquivo recebe uma chave própria no disco privado. A integração usa o link assinado do Resend só durante a cópia. O admin baixa o arquivo pelo servidor, após autorização.

Em **Administração → E-mails**, busque por endereço, assunto ou identificador do provedor e filtre por direção e estado. Os indicadores contam mensagens distintas por evento no arquivo inteiro. A prévia desativa links, imagens e scripts. Use `.tag("better_mail", "private")` no envio de conteúdo sensível para impedir prévia, download e reenvio no painel. O fluxo de recuperação de senha do starter já recebe essa proteção. O assunto e os endereços principais continuam visíveis.

O envio de teste usa o transporte configurado e aceita um anexo PDF, PNG ou JPEG de até 2 MB. O reenvio cria uma nova mensagem com o remetente configurado e somente o destinatário informado. O painel não encaminha mensagens recebidas. O worker lê os anexos do disco de origem e preserva os identificadores de imagens embutidas. O reenvio fica indisponível se faltar algum arquivo.

#### Armazenamento dos anexos

Use `MAIL_ATTACHMENTS_DISK=local` para salvar em `storage/app/private/notifications/mail/`. Quando o servidor e o worker usam máquinas diferentes, use um volume persistente compartilhado ou um bucket privado. O disco `public` é recusado.

Para [Cloudflare R2](https://developers.cloudflare.com/r2/api/s3/api/), configure o disco S3 do Laravel no servidor e no worker. Guarde as credenciais de leitura, gravação e exclusão nos segredos do ambiente.

```dotenv
MAIL_ATTACHMENTS_DISK=s3
AWS_ACCESS_KEY_ID=<chave>
AWS_SECRET_ACCESS_KEY=<segredo>
AWS_DEFAULT_REGION=auto
AWS_BUCKET=<bucket-privado>
AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
AWS_USE_PATH_STYLE_ENDPOINT=true
```

Cada anexo mantém o nome do disco usado na gravação. A troca de disco afeta novos arquivos. Mantenha os discos anteriores acessíveis. O corpo e os metadados da mensagem ficam criptografados no banco. Os arquivos usam a proteção do disco ou do bucket.

Após a migração, rode `cargo laravel mail:archive-attachments` com a chave de leitura do provedor configurada para recuperar anexos pendentes de mensagens já catalogadas. O comando também detecta objetos ausentes. No admin, use **Sincronizar anexos pendentes** para uma mensagem. A recuperação depende da disponibilidade do arquivo no provedor.

A limpeza vem desativada. Para excluir mensagens e seus dados associados 30 dias após a primeira gravação, defina `MAIL_RETENTION_DAYS=30` e agende `cargo laravel schedule:run` a cada minuto. Use `0` para conservar o histórico. Se a exclusão do objeto falhar, a próxima limpeza tentará remover o arquivo novamente.

Para reagir ao conteúdo disponível, escute `notifications::mail::events::MessageArchived` e consulte `notifications::mail::queries::content` com o modelo correspondente. Para trocar o provedor, implemente `notifications::mail::contracts::MailProvider` na integração, valide as notificações ali e entregue `IncomingEvent` à ação `archive_event`. Selecione o provider em `src/app.rs` e configure o transporte de envio do Laravel. A infraestrutura rejeita consultas remotas de mensagens pertencentes a outra integração.

#### Catálogo de modelos

Abra **Administração → E-mails → Modelos**. A página chama `laravel::mail::render` para o item selecionado. A recuperação de senha e a verificação de e-mail usam os mailables do Laravel com links fictícios. A versão local em `resources/views/vendor/laravel/auth/reset-password.html` substitui a original. A prévia não usa dados de usuários nem passa pela fila de envio.

Para testar um modelo, clique em **Enviar teste**. O campo começa com seu e-mail. Busque outro usuário por nome ou e-mail ou digite um endereço de teste. Ao confirmar, o servidor gera o HTML e o texto com os mesmos exemplos da prévia e adiciona `[Teste]` ao assunto. A fila usa o transporte configurado e apenas o destinatário informado, sem cópias. Com `MAIL_MAILER=log`, o worker só registra a mensagem no log. O envio avulso e o teste de modelos compartilham o limite de cinco tentativas por minuto.

Abra a aba **Variáveis** para ver os nomes, os tipos e os valores usados na prévia. A origem indica se o valor veio do mailable do Laravel, do arquivo de exemplo ou do gerador automático. O painel separa as globais do Laravel e mostra o envelope com assunto, remetente e destinatários disponíveis. O destinatário costuma ser definido no envio.

O MiniJinja identifica caminhos como `order.id` no modelo e nos arquivos carregados pela prévia. Uma coleção aparece como lista, com os itens de exemplo. Chaves calculadas em tempo de execução e arquivos que só seriam carregados em outra condição podem ficar de fora. Se o exemplo falhar, o painel ainda lista as variáveis que conseguir ler diretamente do HTML local.

Para adicionar um modelo, crie um arquivo HTML em uma das pastas abaixo. O catálogo usa o nome da view e dispensa registro por modelo.

| Arquivo | Nome da view |
| --- | --- |
| `resources/views/mail/orders/receipt.html` | `mail.orders.receipt` |
| `crates/infrastructure/notifications/resources/views/mail/test-message.html` | `better-mail::mail.test-message` |
| `resources/views/vendor/better-mail/mail/test-message.html` | Substitui a versão da crate |

O catálogo lê as views da aplicação quando você abre a página. Para crates, `build.rs` inclui os nomes e arquivos na compilação. A aplicação registra as views dos domínios, da infraestrutura e das integrações pelo nome da pasta da crate. A crate de notificações mantém o namespace `better-mail` para preservar as personalizações existentes. Cada painel habilitado registra o próprio namespace. `npm run dev` observa alterações em HTML e JSON nas crates. Em produção, publique o binário atualizado. Coloque partes reutilizáveis em `partials/`, `components/` ou `layouts/`, ou use um nome iniciado por `_`.

O catálogo gera exemplos para variáveis simples e aninhadas. Para coleções, condições ou valores específicos, adicione um arquivo opcional ao lado da view, como `receipt.preview.json`. Use somente dados fictícios.

```json
{
    "subject": "Recibo do pedido",
    "order": { "id": 1042 },
    "items": [{ "name": "Caderno", "quantity": 2 }]
}
```

Nas views descobertas por arquivo, o assunto de exemplo vem de `subject` ou do nome do arquivo. Um assunto calculado apenas em Rust pode ser diferente. HTML montado inteiramente em código e modelos hospedados apenas no provedor ficam fora do catálogo local.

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
| `crates/infrastructure/notifications/` | Arquivo de mensagens, eventos de entrega, sincronização e retenção |
| `crates/integrations/integration-resend/` | Assinaturas, notificações e API do Resend |
| `crates/domains/teams/` | Equipes, proprietários, membros e acesso por equipe |
| `crates/domains/feature-flags/` | Alteração de flags e histórico administrativo |
| `crates/panels/panel-app/` | Entrada pública, autenticação e painel do usuário |
| `crates/panels/panel-admin/` | Administração e configurações |
| `crates/server/` | Binário que registra os painéis habilitados |
| `resources/` | CSS e componentes React compartilhados |

Cada painel consome os domínios e a infraestrutura pelas APIs públicas. Em `notifications`, cada canal tem seu módulo em `src/`. O e-mail fica em `src/mail/`. Cada provedor externo fica em `crates/integrations/integration-<provedor>/`. Veja as [regras de integração](.ai/rules/integrations.md).

### Feature flags

Em uma instalação existente, rode `cargo laravel migrate` antes de abrir a nova versão. A administração usa `FEATURE_STORE=database` na conexão padrão para gravar a mudança e o histórico na mesma transação.

Abra **Administração → Gerenciar feature flags**. O painel lista as definições compiladas no binário. Para mudar uma flag individual, busque a conta pelo ID ou pelo e-mail completo. Para uma equipe, pesquise o identificador exato. Cada flag tem um escopo fixo. As escolhas da equipe continuam vinculadas ao ID mesmo após a troca do identificador.

| Flag | Escopo | Padrão | Efeito |
| --- | --- | --- | --- |
| `accounts.registration` | Global | Ativa | Ao desativar, os links de cadastro somem e as requisições GET e POST para `/register` retornam 404 para visitantes. O login continua disponível. |
| `accounts.two_factor` | Global | Inativa | Exige verificação após o login com senha nos dois painéis. |
| `teams.member_directory` | Equipe | Inativa | Exibe a lista de membros com nome e e-mail aos participantes da equipe. O proprietário mantém o acesso para administrar a equipe. |
| `panel_app.compact_dashboard` | Usuário | Inativa | Ao ativar, a conta selecionada vê uma versão compacta de `/app`. |

A primeira avaliação grava o resultado. **Restaurar padrão** apaga o valor daquele escopo e a próxima avaliação executa a definição de novo. Consultar a conta no admin preserva essa escolha. O histórico mostra as 25 alterações administrativas mais recentes, sem o conteúdo das variantes.

Para adicionar uma flag, declare-a em `src/flags.rs` do domínio ou painel responsável. Siga as [regras de feature flags](.ai/rules/feature-flags.md) e os [exemplos do Laravel para Rust](https://laravel.com/rust/docs/feature-flags).

## Design system

A identidade global fica no [DESIGN.md](DESIGN.md), no formato do [Google](https://github.com/google-labs-code/design.md). O [índice de componentes](docs/components.md) reúne os controles, as composições prontas e os exemplos sem estilo. Rode `npm run storybook` e abra [o catálogo](http://127.0.0.1:6006/?path=/story/fundamentos-identidade-visual--overview) sem iniciar o servidor Rust ou conectar ao banco.

### Trocar a marca

1. Edite os blocos YAML do `DESIGN.md`. Comece pelos pares `primary` e `on-primary` dos dois modos. Ao trocar a família tipográfica, carregue os arquivos da nova fonte em `resources/css/app.css`.
2. Confira o resultado no Storybook. A barra superior alterna entre claro, escuro, confortável e compacto. O Vite atualiza o tema ao salvar. Para comparar um arquivo candidato com a versão atual, use `npm run design:diff -- caminho/para/DESIGN.md`.
3. Execute `npm run design:build` e `npm run design:check`. Versione `resources/css/theme.generated.css` com o documento. A checagem valida referências, contraste de pares, tokens necessários e divergências do CSS.

O adaptador em `resources/css/heroui.css` liga o tema às variáveis de HeroUI e Tailwind. Novos tokens geram propriedades `--ds-*` e precisam ser associados aos estilos que os consomem. Por padrão, `panel-app` usa espaçamento confortável e `panel-admin` usa o compacto. Altere `data-density` e `data-theme` na raiz de `resources/views/app.html` de cada painel para mudar esses padrões.

### Criar componentes

Use imports específicos como `@/components/ui/button` ou `@/components/forms/text-input`. As partes do HeroUI e as variantes permanecem acessíveis pela API local. Para uma aparência totalmente própria, confira o [exemplo headless](resources/stories/foundations/headless.stories.tsx). Agrupe composições compartilhadas por uso em `resources/js/components`. Mantenha regras de negócio e rotas no painel.

Adicione exemplos em `resources/stories`, incluindo testes de interação para os comportamentos próprios. Instale o navegador uma vez com `npx playwright install chromium --only-shell`. Rode `npm run test:stories` e gere a versão estática do catálogo em `storybook-static/` com `npm run build-storybook`. O catálogo tem uma entrada separada dos painéis.

## Adaptar a um novo produto

- Altere `APP_NAME` no `.env` e no `.env.example` do novo projeto. Esse nome alimenta a interface, os títulos de página e o remetente padrão.
- Personalize o tema em `DESIGN.md`, a marca em `crates/panels/panel-app/resources/js/components/app-name.tsx`, a ilustração em `layers-art.tsx` e o ícone em `public/favicon.svg`.
- Troque a entrada pública em `crates/panels/panel-app/resources/js/features/landing/pages/index.tsx`. O menu autenticado fica em `layouts/panel-layout.tsx` e os caminhos compartilhados em `lib/urls.ts` do mesmo painel.
- Configure os destinos da barra lateral administrativa em `crates/panels/panel-admin/resources/js/layouts/admin-layout.tsx` e as URLs em `lib/urls.ts`. Use o mesmo layout persistente nas páginas novas para preservar o estado do menu.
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
npm run design:check
npm run types:check
npm run check
npm run test:stories
npm run build-storybook
npm run build:ssr
```

Os testes usam SQLite em memória. Para servir o frontend compilado sem Vite, execute `npm run build` e depois `cargo laravel serve`. Se a fila estiver no banco, rode também `cargo laravel queue:work` em outro terminal.

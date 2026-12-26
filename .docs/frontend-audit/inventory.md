# O que está disponível e o que foi exercitado

Revisão `931bd17` • 26/12/2026 • ambiente local • três painéis compilados juntos.

A [lista real de rotas](evidence/routes.txt) tem **143 entradas**, contando um registro por combinação de métodos e caminho. São 81 GET/HEAD, 41 POST, 13 DELETE, 6 PUT, 1 PUT/PATCH e 1 GET/POST/HEAD. Inclui endpoints, exportações e fallbacks. A contagem de telas parte de **36 arquivos de página** em React. Há 23 em [panel-app](../../crates/panels/panel-app/resources/js/features), 11 em [panel-admin](../../crates/panels/panel-admin/resources/js/features) e 2 em [panel-docs](../../crates/panels/panel-docs/resources/js/features).

Os 33 arquivos de conteúdo e os três pontos de entrada de erro foram lidos. Os três de erro reexportam o mesmo [ErrorPage](../../resources/js/components/error-page.tsx). O navegador encontrou os 33 conteúdos e erros dos painéis app e admin. A URL inexistente em docs caiu no app. O componente de erro próprio de docs foi revisado por código, sem forçar uma falha interna no painel.

## Matriz de páginas

Uma linha pode agrupar páginas da mesma tarefa. Os nomes da coluna central são os componentes Inertia. A [matriz bruta](evidence/browser.ndjson) traz 87 combinações de rota, estado e tema em quatro larguras, totalizando 348 observações. Os parâmetros de autenticação foram omitidos. As sessões, a reprodução e os limites estão no [caderno de teste](evidence/README.md).

### Membro e desenvolvedor

| Entrada | Componente de panel-app | Cobertura e condição |
|---|---|---|
| `/` | `landing/identity`, `landing/index` | Visitante no ID e no starter. Cadastro condicionado à flag. |
| `/login`, `/register` | `auth/login`, `auth/register` | Dois modos. Formulários, cadastro, senha, autenticação e redirecionamento. |
| `/forgot-password`, `/reset-password/{token}` | `auth/forgot-password`, `auth/reset-password` | Pedido local, estado inválido. Em execução adicional, link válido, redefinição e reuso recusado. |
| `/app/two-factor` | `two-factor/challenge` | Cadastro de fator, TOTP, passkey virtual e recuperação em sessões isoladas. `/two-factor-challenge` redireciona para cá. |
| `/app` | `connections/index` | ID com 0 e 88 autorizações, histórico, busca, remoção e estados com e sem MCP. |
| `/app/account/profile`, `/app/account/security` | `profile/edit`, `profile/security` | Dois modos. Avatar, senha, dispositivos, fatores, recuperação e erros no ID. |
| `/app/confirm-password`, `/app/account/tokens` | `auth/confirm-password`, `profile/tokens` | Abandono, confirmação, emissão, cópia, homônimos, revogação e API. |
| `/authorize`, `/app/mcp/authorize` | `consent/show`, `consent/agent` | Pedidos válidos de app e agente. Permissões, recusa, retorno e abas simultâneas. |
| `/developers`, `/apps/{client_id}` | `guide/index`, `applications/public` | Guia externo e projeto ativo com publicação habilitada. |
| `/app/developers` | `applications/index` | Conta vazia e 20 cadastros. Busca e filtros por ambiente. |
| `/app/developers/create` | `applications/create` | Livre, limite, URL inválida, colisão de projeto, rascunho do MCP. |
| `/app/developers/{client}` | `applications/show` | Ativo em teste e produção, pendente, desativado e rejeitado. Histórico de 30 eventos, configuração, credencial e publicação. |
| `/app`, `/app/teams/create`, `/app/teams/{team}` | `home/index`, `teams/create`, `teams/show` | Starter com equipe, sem equipe e membro. Criação, edição e exclusão em exercício separado. |
| Recurso inexistente | `error/index` | 404 público e ausência sob /docs. |

### Administração

| Entrada | Componente de panel-admin | Cobertura e condição |
|---|---|---|
| `/admin/identity` | `operations/index` | ID com administrador. Contas, Aplicações, Em análise, Acessos, Auditoria e Chaves. Registro de [filtros](evidence/admin-filtros.json) e [percursos](evidence/admin-tarefas.json). |
| `/admin` | `home/index` | Starter, visão geral. No ID, 404 mesmo como administrador. |
| `/admin/teams`, `/create` e `/{team}` sob essa lista | `teams/index`, `teams/create`, `teams/show` | Starter, pesquisa, validação e ida e volta. |
| `/admin/setup/feature-flags` | `feature-flags/index` | Starter, seleção de alvo e inspeção do pedido interceptado antes da gravação. |
| `/admin/setup/mail`, `/{mail_message}`, `/templates`, `/test` sob essa lista | `mail/index`, `mail/show`, `mail/templates`, `mail/test` | Starter, arquivo sintético, detalhe, modelo, formulário. Destinatários retornam JSON, anexo é download. Nenhum envio real. |
| Sem permissão ou registro inexistente | `error/index` | 403 de membro em /admin/identity e 404 de equipe inexistente. |

[Rotas de app](../../crates/panels/panel-app/src/routes/mod.rs) e [rotas administrativas](../../crates/panels/panel-admin/src/routes/mod.rs) mostram a separação. Um menu que reúna todas as rotas registradas levaria o operador a recursos indisponíveis no modo ativo.

### Documentação

O componente `articles/show` serve 17 destinos. O [manifesto](../../crates/panels/panel-docs/resources/markdown/navigation.json) é a referência de títulos e ordem.

| Grupo | URLs relativas a `/docs` |
|---|---|
| Introdução | raiz, `/quickstart` |
| Apps | `/apps/registro`, `/apps/retorno`, `/apps/publicacao`, `/apps/credenciais` |
| Login | `/login/oidc`, `/login/identidade` |
| API | `/api/mcp`, `/api/discovery`, `/api/authorize`, `/api/token`, `/api/userinfo`, `/api/jwks`, `/api/me` |
| Ajuda | `/ajuda/erros`, `/ajuda/faq` |

Cada artigo foi aberto nos temas claro e escuro. [Busca, Markdown e seções](evidence/dev-guias.json) têm validação própria. O catálogo também expõe as variantes Markdown, `/docs.md`, `/llms.txt`, `/llms-full.txt` e `/docs/sitemap.xml`. A página `error/index` de docs existe no bundle, mas o registro de rotas de artigos é exato.

## Operações por trás da interface

| Entrada no código | Regra e consequência para o produto |
|---|---|
| [Conta](../../crates/domains/accounts/src/models/user.rs) e [identidade](../../crates/domains/accounts/src/identity.rs) | A sessão carrega versão da identidade e prova de entrada. A suspensão impede o acesso. Administrador ativo não suspende a si mesmo nem outro administrador. |
| [Aplicação e política](../../crates/domains/identity/src/models/client.rs), [cadastro](../../crates/domains/identity/src/actions/register_client.rs) | Gerir app requer ser dono. Projeto e ambiente formam par único por dono. Limite de 20 cadastros, inclusive inativos. Teste entra ativo, produção nasce pendente. Publicação da página é uma escolha adicional. |
| [Autorizações](../../crates/domains/identity/src/models/grant.rs) e [consultas](../../crates/domains/identity/src/queries/mod.rs) | Subject liga uma conta ao publicador. Grant identifica conta, cliente e geração da autorização. Um histórico de atividade preserva eventos mesmo após retirada. |
| [Operações](../../crates/panels/panel-admin/src/features/identity/operations/queries.rs) e [auditoria](../../crates/domains/identity-admin/src/models/identity_audit.rs) | Filtros e totais independentes. Páginas de 12 contas, 8 apps ou 20 eventos. Auditoria registra ator, operação, alvo e horário. O vínculo de publicador não é oferecido como percurso pela UI. |
| [Tokens pessoais](../../crates/panels/panel-app/src/routes/account/profile.rs) e [API](../../src/routes/api.rs) | Confirmação recente para gerenciar tokens de leitura de conta. Não habilitam as capacidades do MCP. |
| [MCP](../../crates/domains/identity-mcp/src/tools.rs) e [acesso](../../crates/domains/identity-mcp/src/tokens.rs) | Cinco ferramentas por padrão. `get_account`, `list_connections`, `list_applications`, `get_application` e `prepare_application`. Ações opcionais independentes `update_application_profile` e `revoke_connection`. Cadastro final no navegador. Nenhuma função administrativa. |
| [Equipes](../../crates/domains/teams/src/models/team.rs) e [contexto](../../crates/panels/panel-app/src/shared/middleware/team.rs) | No starter, a equipe atual muda a navegação e as permissões. O modo ID dispensa essa etapa. |

**Variações.** [accounts.registration](../../crates/domains/accounts/src/flags.rs) começa habilitada. `accounts.two_factor` inicia desligada no starter. O [fluxo do ID](../../crates/panels/panel-app/src/shared/two_factor.rs) tem regras próprias e o atalho de senha local foi isolado. [panel_app.compact_dashboard](../../crates/panels/panel-app/src/flags.rs) e [teams.member_directory](../../crates/domains/teams/src/flags.rs) iniciam desligadas. As variantes dessas flags foram mapeadas no código, sem percorrer todas as combinações. A composição React está no [relatório visual](design-system.md).

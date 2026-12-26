# He4rt ID

[![He4rt ID — Você faz o app. A He4rt faz o login.](.github/social-preview.png)](https://id.heartdevs.com/)

O **He4rt ID** oferece login único (SSO) com OpenID Connect para os apps da comunidade He4rt Developers. Quem já tem uma conta He4rt pode entrar no seu app sem criar outra senha.

[Integrar o primeiro login](https://id.heartdevs.com/docs/quickstart) · [Conectar um agente por MCP](https://id.heartdevs.com/docs/api/mcp) · [Documentação](https://id.heartdevs.com/docs)

O ID gerencia a conta, as passkeys, o segundo fator, os dispositivos e o consentimento. Cada app associa o par `(iss, sub)` aos próprios dados e decide as permissões da pessoa.

O projeto usa Laravel para Rust, Inertia e React. Um único binário serve o provedor OpenID Connect, o servidor MCP, os painéis e a documentação.

## Iniciar

Use Rust 1.99 ou superior e Node.js 22.18+, 24.11+ ou 26+ com npm.

```sh
npm run setup
npm run dev
```

O primeiro comando instala as dependências, cria o `.env` com `HE4RT_ID=true`, gera a chave e aplica as migrações em um SQLite local. O segundo inicia o servidor, a fila e o Vite. Abra [localhost:8000](http://localhost:8000). Use `localhost` em vez do IP, porque o navegador só aceita os cookies seguros do login em uma origem confiável.

| Caminho | Quem acessa | Função |
| --- | --- | --- |
| `/` | Todos | Apresentação do ID |
| `/register`, `/login`, `/forgot-password` | Visitantes | Criar conta, entrar e recuperar a senha |
| `/app` | Contas | Aplicações conectadas e atividade recente |
| `/app/account/profile`, `/app/account/security` | Contas | Perfil, senha, segundo fator, códigos de recuperação e sessões |
| `/app/account/tokens` | Contas com senha confirmada | Criar, consultar e revogar tokens pessoais |
| `GET /api/me` | Ferramentas com um token pessoal | Consultar ID e nome da conta |
| `/docs`, `/docs/quickstart` | Todos | Guias de integração para a comunidade e referência da API |
| `/llms.txt`, `/llms-full.txt` | Todos | Índice para agentes e documentação completa em Markdown |
| `/app/developers` | Contas | Cadastro de aplicações, dados do projeto, segredos e teste de conexão |
| `/apps/{client_id}` | Todos | Página de um app ativo publicada pelo responsável |
| `/admin/identity` | Administradores | Contas, aplicações, acessos, auditoria e chaves |
| `/.well-known/openid-configuration`, `/jwks.json` | Aplicações | Descoberta e chaves públicas |
| `/mcp` | Agentes autorizados | [Conta, conexões e apps via OAuth](crates/panels/panel-docs/resources/markdown/api/mcp.mdx) |
| `/authorize`, `/token`, `/userinfo` | Aplicações | Protocolo OpenID Connect |

O Laravel usa `APP_LOCALE=pt_BR` e `APP_FALLBACK_LOCALE=en` para as mensagens de autenticação e os e-mails da conta. As traduções ficam em [lang/pt_BR.json](lang/pt_BR.json).

O cadastro pede um aplicativo autenticador ou uma chave de acesso. Para usar só a senha no seu computador, defina `HE4RT_ID_LOCAL_PASSWORD_ONLY=true` no `.env`. Essa opção não tem efeito em produção. Com `MAIL_MAILER=log`, o link de recuperação de senha aparece no terminal.

O Laravel gerencia os novos autenticadores TOTP do He4rt ID. Quem já tinha um autenticador continua usando a mesma chave. O primeiro método cadastrado gera dez códigos de recuperação de uso único. O banco guarda só o resumo de cada um. Em **Segurança**, a pessoa gera códigos novos ou remove um método para trocar de aparelho. As duas ações exigem um segundo fator confirmado nos últimos dez minutos.

Para gerenciar tokens pessoais, trocar o segredo de uma aplicação ou desativá-la, confirme sua senha. A confirmação vale por dez minutos.

### Primeiro administrador

Crie a conta em `/register` e execute o comando abaixo. A pessoa precisa entrar de novo. Use `--remove` para retirar o acesso.

```sh
cargo laravel identity:admin pessoa@example.com
```

## Usar um token pessoal

Em **Segurança → Gerenciar tokens**, dê um nome à ferramenta e clique em **Criar token**. Copie o valor antes de sair da página. Ele aparece uma única vez. Guarde-o em um gerenciador de segredos e disponibilize-o à sua ferramenta como `HE4RT_TOKEN`.

```sh
curl --fail --silent --show-error -H "Authorization: Bearer $HE4RT_TOKEN" http://localhost:8000/api/me
```

Cada token vale por 30 dias e tem apenas a permissão `account:read`. A resposta contém `id` e `name`. O endpoint aceita até 60 requisições por minuto. Para entrar em uma aplicação de terceiros, use o fluxo OpenID Connect abaixo. O endpoint `/userinfo` recusa tokens pessoais.

Em **Gerenciar tokens**, consulte o último uso e revogue um token individualmente. Sair de um ou de todos os dispositivos mantém os tokens pessoais. Alterar ou redefinir a senha e suspender a conta revogam todos eles. O agendador executa `auth:prune-tokens` diariamente para remover registros vencidos há mais de 24 horas. O acesso termina assim que o token expira.

## Conectar uma aplicação

Comece pelo [primeiro login](http://localhost:8000/docs/quickstart). O exemplo acompanha um clube de leitura desde o cadastro do app até a identificação de um membro que voltou para votar.

1. Cadastre a aplicação em `/app/developers` com a URL de retorno HTTPS. No ambiente de teste, `http://localhost`, `http://127.0.0.1` e domínios `.test` também valem. Guarde o segredo no backend, porque ele aparece uma única vez.
2. No ambiente de teste, o app já nasce ativo e o membro vê um aviso ao autorizar. Em produção, um administrador confere o domínio e aprova o cadastro em `/admin/identity`.
3. Aponte uma biblioteca OpenID Connect para o emissor, que é o `APP_URL`. Use o fluxo de código com PKCE S256, `state`, `nonce`, escopo `openid` e autenticação `client_secret_basic`.
4. Vincule a conta local pelo par `(iss, sub)`. O ID envia somente o identificador da pessoa e não informa nome, e-mail ou papéis.

Em **Sobre o projeto**, o responsável pode informar uma descrição, o repositório público e a landing page. Quem autorizou o app vê esses dados em **Aplicações conectadas**. Para compartilhar a apresentação com qualquer pessoa, marque **Publicar página do app** e salve. O link fica disponível quando o app está ativo. Desmarque a opção e salve para retirar a página.

O código vale 60 segundos e serve para uma única troca. O token de acesso e o ID token valem cinco minutos.

Cada app gerencia a própria sessão. Sair do ID ou remover um dispositivo não encerra sessões externas. Sair de todos ou dos outros dispositivos e suspender a conta invalidam códigos e tokens anteriores. Retirar o acesso em `/app` invalida os códigos e tokens da aplicação e exige um novo consentimento.

## Publicar um artigo

1. Crie um arquivo em [`panel-docs/resources/markdown/`](crates/panels/panel-docs/resources/markdown/), por exemplo `apps/exemplo.mdx`. Essa pasta é pública e faz parte do build do frontend. Mantenha pesquisas internas e rascunhos privados fora dela.
2. Em [`navigation.json`](crates/panels/panel-docs/resources/markdown/navigation.json), acrescente `{"slug":"apps/exemplo","title":"Meu primeiro app","description":"Crie uma votação no clube."}` na posição de leitura desejada. O painel usa esse título como H1 e inclui as seções `##` e `###` no índice lateral.
3. Rode `npm run dev` e abra `/docs/apps/exemplo`. Confira também `/docs/apps/exemplo.md`. **Copiar Markdown** e **Baixar .md** usam o mesmo conteúdo. Os links absolutos dos arquivos e do [sitemap](http://localhost:8000/docs/sitemap.xml) usam `APP_URL`.

Use Markdown e os componentes dos [exemplos de login](crates/panels/panel-docs/resources/markdown/quickstart.mdx) e da [referência da API](crates/panels/panel-docs/resources/markdown/api/). Escreva cada tag em uma linha própria, com atributos entre aspas duplas. Use apenas os componentes reconhecidos pelo [exportador](crates/panels/panel-docs/build/markdown.rs). Para que a versão de texto fique completa, evite expressões JavaScript, imports e HTML avulso no MDX.

O Rust incorpora os artigos e as exportações no binário. O Vite compila as páginas, exemplos e diagramas para o navegador. Ao publicar uma mudança, reconstrua ambos a partir do mesmo commit.

## Arquitetura

| Componente | Responsabilidade |
| --- | --- |
| [Domínio de identidade](crates/domains/identity/src/) | Clientes, consentimento, [emissor](crates/domains/identity/src/issuer/), chaves de assinatura |
| [Administração do ID](crates/domains/identity-admin/src/) | Revisão de aplicações, privilégios, rotação de chave e auditoria |
| [Endpoints OIDC](src/routes/oidc.rs) | Descoberta, JWKS, `/token` e `/userinfo` |
| [Painel do usuário](crates/panels/panel-app/) | Autenticação, `/authorize`, conta e Developers |
| [Painel de documentação](crates/panels/panel-docs/) | Leitor MDX, busca, Markdown e descoberta por agentes |
| [Painel administrativo](crates/panels/panel-admin/) | Telas do He4rt Admin |

As [regras do projeto](.ai/rules/index.md) detalham a organização do workspace. O [guia do starter](docs/starter.md) descreve o modo convencional, com `HE4RT_ID=false`, e os recursos compartilhados de e-mail e design system. O pacote raiz e o binário se chamam `he4rt-id`. O pacote `server` compila o executável e a biblioteca raiz continua disponível como `app`.

## Testar

```sh
cargo test --workspace --locked
npm run test:stories
cargo build -p server && npm run build && npm run test:id
```

A última linha abre o Chromium e percorre documentação, cadastro, SSO, Developers e Admin contra o servidor compilado. Ela usa um SQLite temporário. A [CI](.github/workflows/ci.yml) repete o percurso no PostgreSQL.

## Publicar

Siga o [guia de deploy](DEPLOY.md).

[Plano de evolução](docs/research/4-step/roadmap.md) · [Pesquisa de arquitetura](docs/research/README.md) · [Design](DESIGN.md)

# He4rt ID

O He4rt ID é a conta única da He4rt. Ele oferece login com OpenID Connect para os produtos da casa e para aplicações da comunidade. A conta, o segundo fator, os dispositivos e o consentimento ficam no ID. Cada produto associa o par `(iss, sub)` aos próprios dados e decide as permissões da pessoa.

Tudo roda em um único binário Rust, com páginas em Inertia e React. O mesmo processo serve o ID, o emissor OpenID Connect, a Academy, a Conf, o Developers e o Admin.

## Iniciar

Use Rust 1.99 ou superior e Node.js 22.18+, 24.11+ ou 26+ com npm.

```sh
npm run setup
npm run dev
```

O primeiro comando instala as dependências, cria o `.env` com `HE4RT_ID=true`, gera a chave e aplica as migrações em um SQLite local. O segundo inicia o servidor, a fila e o Vite. Abra [localhost:8000](http://localhost:8000). Use `localhost` em vez do IP, porque o navegador só aceita os cookies seguros dos produtos em uma origem confiável.

| Caminho | Quem acessa | Função |
| --- | --- | --- |
| `/` | Todos | Apresentação do ID |
| `/register`, `/login`, `/forgot-password` | Visitantes | Criar conta, entrar e recuperar a senha |
| `/app` | Contas | Aplicações conectadas e atividade recente |
| `/app/account/profile`, `/app/account/security` | Contas | Perfil, senha, segundo fator, códigos de recuperação e sessões |
| `/academy`, `/conf` | Todos | Produtos da He4rt, com sessão e dados próprios |
| `/developers` | Todos | Guia de integração |
| `/app/developers` | Contas | Cadastro de aplicações, segredos e teste de conexão |
| `/admin/identity` | Administradores | Contas, instrutores da Academy, aplicações, acessos, auditoria e chaves |
| `/.well-known/openid-configuration`, `/jwks.json` | Aplicações | Descoberta e chaves públicas |
| `/authorize`, `/token`, `/userinfo` | Aplicações | Protocolo OpenID Connect |

O cadastro pede um aplicativo autenticador ou uma chave de acesso. Para usar só a senha no seu computador, defina `HE4RT_ID_LOCAL_PASSWORD_ONLY=true` no `.env`. Essa opção não tem efeito em produção. Com `MAIL_MAILER=log`, o link de recuperação de senha aparece no terminal.

O primeiro método cadastrado gera dez códigos de recuperação de uso único. O banco guarda só o resumo de cada um. Em **Segurança**, a pessoa gera códigos novos ou remove um método para trocar de aparelho. As duas ações exigem um segundo fator confirmado nos últimos dez minutos.

### Primeiro administrador

Crie a conta em `/register` e execute o comando abaixo. A pessoa precisa entrar de novo. Use `--remove` para retirar o acesso.

```sh
cargo laravel identity:admin pessoa@example.com
```

O administrador concede e retira o papel de instrutor da Academy em **Admin → Contas**. A pessoa não precisa ter aberto a Academy antes. Cada mudança entra na auditoria.

## Conectar uma aplicação

1. Cadastre a aplicação em `/app/developers` com a URL de retorno HTTPS. Guarde o segredo no backend, porque ele aparece uma única vez.
2. Um administrador confere o domínio e aprova o cadastro em `/admin/identity`.
3. Aponte uma biblioteca OpenID Connect para o emissor, que é o `APP_URL`. Use o fluxo de código com PKCE S256, `state`, `nonce`, escopo `openid` e autenticação `client_secret_basic`.
4. Vincule a conta local pelo par `(iss, sub)`. O ID envia somente o identificador da pessoa e não informa nome, e-mail ou papéis.

O código vale 60 segundos e serve para uma única troca. O token de acesso e o ID token valem cinco minutos.

| Ação | Academy e Conf | Aplicações externas |
| --- | --- | --- |
| Sair de um produto | Encerra só aquele produto | Sem efeito |
| Sair do ID | Mantém as sessões abertas, por até duas horas | Mantém as sessões abertas |
| Encerrar uma sessão em Segurança | Encerra os produtos abertos por aquele login | A aplicação controla a própria sessão |
| Sair de todos ou suspender a conta | Encerra tudo na próxima requisição | Recusa os tokens emitidos |
| Retirar o acesso em `/app` | Pede autorização na próxima entrada | Recusa códigos e tokens e pede autorização de novo |

## Arquitetura

| Componente | Responsabilidade |
| --- | --- |
| [Domínio de identidade](crates/domains/identity/src/) | Clientes, consentimento, [emissor](crates/domains/identity/src/issuer/), chaves de assinatura e sessões dos produtos |
| [Domínio de produtos](crates/domains/products/src/) | Membros, papéis e progresso da Academy e da Conf |
| [Administração do ID](crates/domains/identity-admin/src/) | Revisão de aplicações, privilégios, rotação de chave e auditoria |
| [Endpoints OIDC](src/routes/oidc.rs) | Descoberta, JWKS, `/token` e `/userinfo` |
| [Painel do usuário](crates/panels/panel-app/) | Autenticação, `/authorize`, conta, Developers, Academy e Conf |
| [Painel administrativo](crates/panels/panel-admin/) | Telas do He4rt Admin |

As [regras do projeto](.ai/rules/index.md) detalham a organização do workspace. O [guia do starter](docs/starter.md) descreve o modo convencional, com `HE4RT_ID=false`, e os recursos compartilhados de e-mail e design system. O pacote e o binário mantêm o nome `laravel-rust-starter`.

## Testar

```sh
cargo test --workspace --locked
npm run test:stories
cargo build -p server && npm run build && npm run test:id
```

A última linha abre o Chromium e percorre cadastro, SSO, produtos, Developers e Admin contra o servidor compilado. Ela usa um SQLite temporário. A [CI](.github/workflows/ci.yml) repete o percurso no PostgreSQL.

## Publicar

Siga o [guia de deploy](DEPLOY.md).

[Plano de evolução](docs/research/4-step/roadmap.md) · [Pesquisa de arquitetura](docs/research/README.md) · [Design](DESIGN.md)

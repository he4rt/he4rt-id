# He4rt ID

O He4rt ID oferece login único com OpenID Connect para aplicações da He4rt. A conta, o segundo fator, os dispositivos e o consentimento ficam no ID. Cada produto associa o par `(iss, sub)` aos próprios dados e decide as permissões da pessoa.

**Piloto local para contas fictícias.** O serviço escuta em loopback e entrega a recuperação de senha em disco. Consulte os [limites do piloto](apps/id/README.md#verificação-e-limites) e a [revisão de dependências](apps/issuer/DEPENDENCIES.md) antes de planejar um ambiente compartilhado.

## Iniciar

Siga a [preparação do Linux e do HTTPS](apps/id/README.md#instalar-em-outra-máquina). Com Rust 1.99, Node 26, Docker local e systemd de usuário instalados, execute na raiz do repositório.

```bash
./scripts/he4rt-id up
./scripts/he4rt-id status
./scripts/he4rt-id test
./scripts/he4rt-id down
```

Abra [Minha conta](https://id.he4rt.localhost:19443) enquanto o serviço estiver ativo. Uma instalação nova exige TOTP. O [guia de operação](apps/id/README.md#operar-o-ambiente) explica como alternar o modo local de senha, promover uma conta de teste e preservar o estado entre reinícios.

- [Teste o SSO entre Academy e Conf](apps/id/README.md#testar-o-login-único).
- [Cadastre uma aplicação independente no Developers](apps/id/README.md#criar-um-projeto-independente).
- [Revise clientes e contas no He4rt Admin](apps/id/README.md#he4rt-admin).

## Arquitetura

| Componente | Responsabilidade |
| --- | --- |
| [Laravel para Rust](crates/panels/panel-app/src/features/account/consent/) e [Inertia + React](crates/panels/panel-app/resources/js/features/account/consent/) | Login, MFA, consentimento e continuidade da sessão |
| [Domínio de identidade](crates/domains/identity/src/) e [PostgreSQL](database/migrations/) | Registro de clientes, tentativas de cinco minutos, atividade e retiradas de acesso |
| [Endpoints OIDC](src/routes/oidc.rs) e [integração privada](crates/integrations/integration-he4rt/src/) | Troca de código com PKCE S256, UserInfo e conferência de sessão dos produtos internos |
| [Gateway Rust](apps/issuer/src/bin/gateway/) e [emissor](apps/issuer/README.md) | TLS, descoberta, chaves, emissão e duas réplicas de UserInfo |
| [Produtos de demonstração](apps/products/README.md) | Clientes Node com bancos e sessões independentes |

Para iniciar apenas o ID, use `HE4RT_DEMOS=0 ./scripts/he4rt-id up` com o serviço parado. O build usa Node para os assets. A execução do ID isolado usa os binários Rust supervisionados pelo [script local](scripts/he4rt-runtime).

## Desenvolvimento

A [CI](.github/workflows/ci.yml) verifica o workspace, o frontend e o emissor. Consulte os [comandos de teste](apps/id/README.md#verificação-e-limites). Com as portas livres, `./scripts/test-he4rt-gateway` verifica a importação do registro antigo e a retomada de uma tentativa após reinício em um banco descartável.

O [guia do starter](docs/starter.md) documenta o modo convencional e os recursos compartilhados. O pacote Cargo e o binário de base mantêm o nome `laravel-rust-starter` por compatibilidade com o workspace. O ambiente do ID tem banco e configuração próprios.

[Plano de evolução](docs/research/4-step/roadmap.md) · [Pesquisa de arquitetura](docs/research/README.md) · [Design](DESIGN.md)

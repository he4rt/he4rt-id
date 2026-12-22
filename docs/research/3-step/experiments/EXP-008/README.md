# EXP-008 · He4rt ID com dois produtos e um publicador

**21/12/2026 · reprodução local em Linux, revisão `6a1a9da`.** Uma conta sintética entrou em dois produtos HTTPS com segundo fator real. Uma segunda conta cadastrou um cliente externo, que precisou de aprovação do operador e consentimento da pessoa. O cadastro e a verificação TOTP usam o starter em modo de identidade. O emissor usa Authkestra 0.16.1 em processo Rust independente. A seleção para produção permanece aberta.

[Guia de execução](../../../../../apps/id/README.md) · [Matriz de requisitos](../../../1-step/requirements-matrix.md) · [Plano e critérios](../../../4-step/implementation-plan.md)

## Reprodução

Na raiz, com Rust 1.99, Node 26, PostgreSQL 17 em Docker e Chromium confiando no certificado local, execute os comandos do guia. Os testes com navegador gravam contas sintéticas no ambiente persistente. O ensaio do emissor usa outro PostgreSQL descartável.

```bash
./scripts/he4rt-id up
./scripts/he4rt-id test
cargo test --workspace --locked
(cd apps/issuer && cargo build --locked && cargo test --locked && node tests/flow.mjs)
npm run types:check
npm run design:check
node_modules/.bin/vp check apps/id apps/issuer apps/products crates/panels/panel-app/resources/js
```

Passaram 123 testes no workspace principal, quatro testes Rust do emissor, sete testes do controlador e três dos produtos. Também passaram o ensaio de concorrência e rotação, as duas jornadas em Chromium, a verificação de tipos, o design e o lint dos caminhos acima. A verificação global `npm run check` registrou formatação pendente em 15 arquivos dos experimentos anteriores e em `.claude/settings.local.json`.

## Evidência e limites

As referências abaixo indicam onde repetir cada observação. O navegador usa as páginas HTTPS e o servidor real de contas. No cenário externo o Playwright intercepta a URL do terceiro e representa seu backend em um contexto HTTP separado. O cadastro, a decisão, os tokens e as consultas passam pelos serviços da demonstração.

| REQ | Evidência observada |
| --- | --- |
| 001 | [Cadastro direto](../../../../../apps/id/test/developers.mjs) e [cadastro iniciado pela Academy](../../../../../apps/id/test/browser.mjs) sem equipe. |
| 002 | O navegador concluiu a prova TOTP e voltou à origem da primeira tentativa. O [registro](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/test/provider.test.mjs) rejeitou troca de conta e tentativa vencida. |
| 003 | Os dois [clientes](../../../../../apps/products/oidc.mjs) descobriram o emissor HTTPS e exigiram a origem configurada. |
| 004 | [Validação do pedido](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/test/provider.test.mjs) separou retorno divergente, parâmetros repetidos e aplicativo ausente. O cliente pendente e o desativado foram barrados. |
| 005 | Duas abas iniciadas antes do login receberam tentativas distintas. A segunda foi retomada por recarga. O consumo depende do cookie da tentativa. |
| 006 | S256 usado nos três clientes internos e no externo. Pedido sem desafio ou com método plain foi recusado. |
| 007 | Recusa explícita manteve a sessão anterior. O cliente externo recebeu código após consentimento. Depois da retirada, o modo silencioso devolveu `consent_required`. |
| 008 | O [emissor](../../../../../apps/issuer/src/bin/issuer.rs) aceita Basic com os componentes codificados. O teste externo trocou o código com a credencial obtida no console. |
| 009 | O código de 60 segundos foi trocado com retorno e verificador do pedido original. A expiração da tentativa de cinco minutos tem teste independente. |
| 010 | No [ensaio integrado](../../../../../apps/issuer/tests/flow.mjs), dois emissores disputaram um código. Uma resposta teve sucesso e a outra retornou `invalid_grant`. Reuso sozinho preserva o token vencedor. |
| 011 | O backend externo e os dois produtos conferiram o nonce. O [teste dos produtos](../../../../../apps/products/products.test.mjs) também cobre divergência. |
| 012 | Os produtos verificaram assinatura, emissor, destinatário e validade. Casos negativos com emissor controlado complementam as jornadas reais. |
| 013 | Duas réplicas de UserInfo leram o JWKS via HTTPS. Tokens das duas gerações permaneceram válidos durante a sobreposição. A retirada após 15 minutos e a rotação emergencial precisam de ensaio próprio. |
| 014 | Mesmo sujeito em clientes diferentes. O estúdio da Academy passou de 403 para acesso permitido com o papel local. A Conf manteve participante. A edição de e-mail pela central ainda não está disponível. |
| 015 | UserInfo retornou apenas `sub`. As duas réplicas recusaram o acesso retirado. Autorizar outra vez não recuperou o token antigo. |
| 016 | `login`, `consent` e `none` exercitados. Preferências de apresentação são aceitas sem alterar o perfil pt-BR. O piloto não implementa seleção de conta nem combinações de prompts. |
| 017 | `max_age=0` exigiu senha e novo TOTP. O produto verificou a atualidade de `auth_time`. |
| 018 | Sair da Academy preservou a Conf. Sair do ID bloqueou novo SSO silencioso, com `login_required`. As sessões locais existentes continuaram independentes. |
| 019 | Retirada e desativação testadas. Falta suspensão da conta inteira, prazo residual aprovado e medição por produto em cenário degradado. |
| 020 | [Dependências do emissor](../../../../../apps/issuer/DEPENDENCIES.md) revisadas no build local. Faltam os avisos de distribuição e a revisão do conjunto final de artefatos. |
| 021 | O alerta transitivo de RSA continua aberto. Faltam conformidade contra este serviço, restauração ensaiada, gestão de chaves e controles de operação. |

## Decisão de engenharia

Continuar a integração **local** com os dois workspaces e sem fork do motor. O isolamento de compilação contorna o conflito de versões do SQLite. O controlador ainda concentra a orquestração e o registro de clientes em uma instância. As duas réplicas no serviço ativo são de UserInfo. O teste de dois emissores roda separadamente.

A próxima prova deve medir suspensão ponta a ponta, incluindo falha de uma réplica e uma sessão já aberta. Antes de permitir terceiros reais, decidir se o sujeito público deve dar lugar a identificadores por setor e como preservar vínculos. A aprovação manual local, o botão de simulação de papel e o armazenamento de chaves em arquivo se limitam ao laboratório.

# EXP-007 · do cadastro ao primeiro acesso na Academy

[Plano da entrega 1](../../../4-step/implementation-plan.md) · [Requisitos](../../../1-step/requirements-matrix.md) · [Preparação do host](host.md) · [Decisão sobre chaves](../../../4-step/decisions/003-chaves-e-revogacao.md)

**21/12/2026 · prova isolada concluída.** O Chromium criou a conta no Sycorax, configurou TOTP, voltou ao cliente de teste da Academy e abriu uma sessão local. Dois processos concorreram pela troca desse mesmo código. Houve uma emissão e uma recusa. O reuso continuou recusado com o código ainda dentro do prazo após reiniciar PostgreSQL e o emissor.

A condição para iniciar a integração também passou. Duas instâncias de UserInfo, sem receber chaves privadas, aceitaram os access tokens das duas gerações. Isso exigiu substituir o caminho de validação do [EXP-004](../EXP-004/README.md) por um recurso mínimo com a biblioteca pública do mesmo projeto. O handler original continua com o comportamento anterior.

## Reproduzir

A partir da raiz, com Docker local e as portas de loopback 19443 e 19101 livres, execute em sequência. A execução completa inclui a prova de rotação.

```bash
cargo fetch --locked
cd docs/research/3-step/experiments/EXP-007
bash run.sh
```

Para executar apenas a prova inicial, use `bash run.sh rotation`. Para a verificação estática use `cargo fmt --check` e `cargo clippy --all-targets --locked -- -D warnings`. A verificação de comportamento é o [orquestrador](run.sh). Uma asserção com falha interrompe o ensaio. Os [pré-requisitos do host](host.md) também se aplicam à execução completa.

Ambiente observado em Linux x86_64, Rust 1.99, Node 26.13.1, npm 11.20.0, Chromium 159 em `/usr/bin/chromium`, Python 3, OpenSSL 4.1.1 e PostgreSQL 17.12. Instalação e build podem precisar de rede. O [lock Rust](Cargo.lock) fixa authkestra-op, engine, resource e store-sqlx em 0.16.1. O [lock Node](package-lock.json) fixa openid-client 6.9.1, jose 6.3.1 e Playwright 1.66.1. O host deriva de ae2102f e verifica separadamente o hash do seu lock após a troca de driver.

Os scripts usam dois bancos descartáveis sucessivos, chaves e segredos aleatórios, usuários fictícios e certificado local temporário. O Node confia nesse certificado. O Chromium do ensaio ignora erros de TLS. O script remove cópia, processos, bancos e volumes ao sair. Permanecem caches usuais e node_modules da bancada. Builds externos só são preservados se configurados. Não usar credenciais reais.

## 1 · A prova de rotação que permite avançar

O [emissor](src/bin/issuer.rs) usa o store PostgreSQL e os handlers públicos de autorização e troca. O cadastro do cliente restringe `allowed_audiences` ao endereço de UserInfo. A audiência do ID token continua sendo `academy`. Cada [recurso Rust](src/bin/userinfo.rs) recebe via pipe somente o emissor, o JWKS público e os tokens a conferir. A [inicialização](fixture.mjs) deixa seu ambiente vazio. Os processos compartilham o mesmo usuário do sistema operacional. O ensaio verifica o material passado a cada processo, sem oferecer isolamento de privilégios de produção.

| Etapa da [prova](rotation.mjs) | Resultado |
| --- | --- |
| Só chave anterior | Access token antigo aceito em A e B |
| Pré-publicação e mudança da assinatura | ID tokens verificáveis por jose, access tokens antigo e novo aceitos em A e B, mesmo sujeito |
| B volta ao conjunto anterior | B recusa o token novo até receber o JWKS atualizado |
| Controles negativos | 15 recusas por réplica, incluindo tipo, ID token, audiência, emissor, escopo, sujeito, cliente, prazos, assinatura, confirmação de posse e kid |
| Retirada antecipada para controle | Antigo recusado nas duas réplicas, novo aceito |

O [perfil de validação](https://www.rfc-editor.org/rfc/rfc9068.html#section-4) é restrito à configuração ensaiada. O recurso exige Bearer com `typ=at+jwt`, RS256, issuer e destinatário exatos, chave identificada, prazo válido, cliente Academy, escopo exclusivo openid e sujeito igual ao da identidade. Rejeita tokens vinculados por cnf. Entrega somente sub. O cliente compara o sujeito de [UserInfo](https://openid.net/specs/openid-connect-core-1_0.html#UserInfoResponse) com o do ID token.

**Revisão independente.** Uma cópia com build e banco novos reproduziu as duas gerações e as recusas. Incorporamos também o controle de réplica atrasada e a conferência dos identificadores de chave. Confirmar a propagação antes de trocar a assinatura. Em operação normal, aguardar a expiração dos tokens anteriores e a margem de relógio antes de retirar a chave. A bancada distribui snapshots por pipe, sem medir o cache HTTP.

## 2 · Um cadastro real em uma aplicação descartável

O [host](host.sh) aplicou 14 migrations e passou em 40 testes de conta antes da instrumentação. O [patch](host/host.patch) habilita o segundo fator por padrão e acrescenta uma leitura autenticada, interna ao laboratório, da conta e do horário de prova recente. O [script de integração](integrate.sh) recompila o servidor com esse patch e compila o frontend original. Os testes de navegador usam essa versão.

```mermaid
sequenceDiagram
    participant A as Academy de teste
    participant B as Ponte HTTPS
    participant S as Sycorax com MFA
    participant O as Emissor Rust
    participant P as PostgreSQL
    A->>B: Iniciar com state, nonce e S256
    B->>S: Cadastro no painel original
    B->>S: Ler conta antes da prova
    S-->>B: Conta sem auth_time
    B->>S: Configurar e confirmar TOTP
    S-->>B: Sessão regenerada, retorno a /app
    B->>S: Conferir conta e prova recente na nova sessão
    B->>O: Consumir tentativa válida para a mesma conta
    O->>P: Registrar concessão interna e código
    O-->>A: Callback via navegador com código e state
    A->>B: Troca com Basic e verifier
    B->>O: Duas instâncias recebem a mesma troca
    O->>P: Disputa pela linha do código
    O-->>B: Uma emissão e um invalid_grant
    B-->>A: Resposta da troca bem-sucedida
    A->>B: Validar JWKS e consultar UserInfo
    A->>A: Criar sessão local por emissor e sujeito
```

A [ponte de laboratório](bridge.mjs) restringe cliente, retorno exato e escopo antes de criar a tentativa por 180 segundos. Liga o identificador opaco à conta da resposta de cadastro e consulta a nova sessão após MFA. A concessão é pré-aprovada apenas para a Academy interna e para openid. A [Academy](academy.mjs) é um RP sintético independente com backend HTTPS. O cadastro, a sessão, a habilitação do fator e a verificação do código são do Sycorax real. O [Playwright](browser.mjs) usa o segredo de provisionamento da própria conta descartável para agir como autenticador.

| Requisitos | Evidência observada |
| --- | --- |
| REQ-001–002 | Cadastro direto e via produto. TOTP incorreto recusado e correto aceito. Sem código enquanto a prova está incompleta. Sessão anterior sem acesso à conta após a prova. Conta trocada, tentativa repetida ou vencida recusadas. Relógio da tentativa avançado em 181 s para o teste de expiração. |
| REQ-003–007 | Discovery e JWKS por HTTPS. Recusa direta de cliente, URI, escopo, método ou desafio indevidos e nonce ausente. Callback com state incorreto recusado. Decisão interna restrita a openid. |
| REQ-008–010 | Basic e verifier do RP real da bancada. A [barreira da disputa](race.mjs) observou os dois processos bloqueados na mesma linha antes de liberar a troca. Uma emissão, uma recusa e reuso recusado depois do reinício. SQL confirmou used e prazo ainda vigente. |
| REQ-011–015 | Assinatura, emissor, audiência e nonce conferidos. UserInfo mínimo. Sessão da Academy vinculada por emissor e sujeito, conferida contra o sujeito persistido. Três contas, zero equipes, uma concessão, um código. |

**Incompatibilidade encontrada.** Com hífen e sublinhado no segredo, o cliente codifica os caracteres no Basic e o [handler publicado](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L698-L709) compara o valor recebido após decodificar Base64 e separar os campos. Reproduzimos invalid_client e o sucesso com o formato bruto em uma comparação controlada. A integração usa 32 bytes aleatórios em hexadecimal. Revalidar a interoperabilidade de [client_secret_basic](https://www.rfc-editor.org/rfc/rfc6749.html#section-2.3.1) antes de aceitar outros formatos.

## Limites e próxima prova

O motor ainda roda em processos auxiliares. A ponte e as sessões do RP estão em memória. A ponte conduz um cadastro por navegador e a central direta é apenas uma confirmação. Não há painel de produção, login de conta existente, migração de vínculos ou consentimento interativo. Gravar a concessão interna e emitir código são operações separadas. Falhas intermediárias, reconciliação e revogação seguem em aberto. A repetição integrada usa uma disputa real por execução. O [EXP-002](../EXP-002/README.md) continua sendo o controle isolado de cinco disputas e erros de troca.

A próxima etapa é a [entrega 2](../../../4-step/implementation-plan.md) com Conf, duas abas, SSO e reautenticação, cache HTTP e rotação completa. A prova atual não autoriza piloto com usuários reais.

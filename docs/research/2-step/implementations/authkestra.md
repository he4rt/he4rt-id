# IMPL-001 · Authkestra OP embarcado

[Requisitos](../../1-step/requirements-matrix.md) · [Registro da fase](../README.md)

**Recomendação para experimento.** Usar os handlers públicos como dependência direta. O ponto de decisão é se o Sycorax consegue retomar a tentativa correta após MFA e impor consentimento antes de emitir um código. A segunda condição é preservar o uso único em PostgreSQL, inclusive com duas réplicas.

## Revisão inspecionada

Em 21/12/2026, a tag `authkestra-op-v0.16.1`, a ponta de `main` observada e o SHA do pacote publicado coincidiam em [1d5d1c71](https://github.com/Authkestra/authkestra/tree/1d5d1c71a720de8001884666f5522ef39d035945), de 17/12/2026. A comparação de `crates/authkestra-op/src` com o pacote Cargo por `diff -qr` não mostrou diferenças. O [manifesto do workspace](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/Cargo.toml#L25) declara edição 2021, sem versão mínima de Rust explícita. Testar em 1.99, versão do starter.

- **REQ-020.** MIT ou Apache-2.0. A [licença MIT](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/LICENSE-MIT) atribui o código a authkestra contributors, 2026. Preservar aviso de direitos e texto da licença ao distribuir cópias ou partes substanciais sob MIT. Avaliar separadamente as transitivas.
- **REQ-021.** O histórico inclui [tratamento de reautenticação](https://github.com/Authkestra/authkestra/commit/dc176742772922ea95ce7bba97ea6c0a1f278992) e [mudança incompatível nas dependências de assinatura](https://github.com/Authkestra/authkestra/commit/6be7d766bd36c2d6da37c73ce9bf011459363a38). A cadência pede testes de contrato ao atualizar. A revisão não atribui certificação OpenID à versão.
- **Custo observado.** O [manifesto do OP](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/Cargo.toml) e `cargo tree --frozen -p authkestra-op --depth 1` no laboratório preliminar confirmam engine, resource e crypto-util, além de jsonwebtoken 12, chrono e ed25519-dalek 3. O padrão seleciona rustls-aws-lc-rs. Redis é opcional. A camada HTTP independe de Axum e Actix.

## Da autorização à emissão

```mermaid
sequenceDiagram
    participant RP as Cliente web
    participant H as Sycorax
    participant O as Authkestra OP
    participant D as OpStore
    RP->>H: Pedido via navegador com state, nonce e desafio
    H->>H: Validar cliente, retorno, sessão, MFA e decisão
    alt Pedido válido recusado
        H-->>RP: access_denied e state via navegador
    else Aprovado
        H->>O: handle_authorize com Identity mínima
        O->>D: store_code com cliente, URI, nonce e PKCE
        O-->>H: Redirect com código e state
        H-->>RP: Retorno via navegador
        RP->>H: Código, autenticação Basic e verifier
        H->>O: handle_token
        O->>D: consume_code após autenticar cliente
        D-->>O: Concessão única
        O->>O: Conferir prazo, cliente, URI, PKCE e escopos
        O-->>H: Tokens com nonce no ID token
        H-->>RP: Resposta do protocolo
    end
```

| REQ | Evidência no código da revisão | Trabalho local e limites |
| --- | --- | --- |
| 001, 002, 007, 018, 019 | [handle_authorize](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/authorize.rs#L142) recebe uma Identity já autenticada e pode gravar o código na mesma invocação. | Sycorax decide conta, MFA, consentimento, suspensão e sessões. Validar retorno antes de enviar recusas. Não usar uma chamada que emite código como pré-validação de consentimento. Revalidar a decisão na retomada. |
| 003, 013 | [OidcDiscovery::from_config](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/discovery.rs#L92) anuncia Basic, POST e clientes públicos. [JwksResponse::new](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/jwks.rs#L26) aceita várias chaves. | Publicar somente capacidades disponíveis. Coordenar troca de chave ativa, publicação antecipada e retenção das anteriores entre réplicas. |
| 004 a 006 | [ClientRegistration::allows_redirect_uri](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/oauth2/client.rs#L176) compara strings com exceção para loopback HTTP. [Autorização](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/authorize.rs#L248) exige S256 e devolve state quando presente. | Restringir o cadastro web a HTTPS e retornos exatos. RP verifica state descartável. Cliente ou retorno inválido resulta em DirectError. |
| 008 a 011 | [handle_token](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L397) recebe requisição, cabeçalho, configuração, store e TokenManager. PresentedCredential e authenticate_client são internos. [Troca padrão](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L1149) consome antes de validar verifier e leva o nonce à emissão. | Chamar o handler completo. Uma falha após consumo pode exigir nova autorização. Medir o comportamento de tokens anteriores em caso de reuso. |
| 012, 014, 015 | [TokenManager::issue_id_token_with_extra](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/token/mod.rs#L670) atribui external_id a sub e inclui identidade aninhada. [handle_userinfo](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/userinfo.rs#L69) verifica token e escopo openid. | Montar Identity por lista de campos permitidos. Conferir também atributos aninhados. RP valida audiência, assinatura, sujeito e nonce. |
| 016, 017 | [Regra de atualidade](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/authorize.rs#L292) compara idade com max_age de modo inclusivo. prompt=login força nova prova. prompt=none sem prova suficiente retorna login_required. | Transportar auth_time real. Reapresentar o mesmo pedido com login ou max_age=0 pode repetir a exigência indefinidamente. Testar uma única reautenticação por transação. O host deve interpretar consent e select_account. |

## Persistência, testes e decisão

[OpStore](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/store.rs#L15) agrega quatro contratos de cliente, código, refresh e dispositivo. CompositeOpStore aceita implementações distintas. Manter apenas o grant de código liberado no piloto. O pacote separado [authkestra-store-sqlx](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/Cargo.toml) usa SQLx 0.8 e feature postgres. Sua [operação consume_code](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/src/lib.rs#L1076) marca uma linha ainda livre e a devolve em um UPDATE. O adaptador traz esquema próprio e guarda a Identity serializada. Definir retenção e governança de migrações antes de adotá-lo.

A revisão estática identificou três grupos de testes upstream. A fase 3 avaliará as provas locais.

- [authorize.rs](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/authorize.rs#L541) cobre retorno divergente, PKCE ausente, plain e sucesso.
- [token.rs](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L2504) cobre troca com PKCE, verifier inválido e URI divergente.
- [test_postgres_concurrency](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/src/lib.rs#L1763) disputa um código entre dez tarefas de um processo. A fase 3 precisa de dois processos e reinício, verificando emissão e consumo juntos.

**Condição de descarte da integração direta.** Se a retomada do MFA exigir contornar uma validação do motor ou se o armazenamento não assegurar unicidade, comparar o custo de adaptar a interface pública com as alternativas antes de assumir um fork.

### Observação da revisão independente

[JWKS](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/jwks.rs#L26) recebe várias chaves públicas. Já [handle_userinfo](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/userinfo.rs#L69) chama validate_token sem indicar audiência. O [gerenciador da revisão](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/token/mod.rs#L842) opera com uma chave de validação por instância. Testar separadamente a continuidade no RP e no recurso. Uma resposta JWKS completa não demonstra que UserInfo aceita o access token da geração anterior. Documentar a política de audiência no adaptador.

# IMPL-002 · OAuth e OIDC por composição

[Índice da fase](../README.md) · [Requisitos](../../1-step/requirements-matrix.md)

**Parecer.** Vale medir o ponto de emissão sem fork. A máquina OAuth expõe o contexto antes de montar sua resposta. A He4rt assumiria a continuidade entre login, consentimento, transação no banco e emissão. Esse custo concentra a incerteza.

## Revisões inspecionadas

Em 21/12/2026, conferimos `.cargo_vcs_info.json`, manifests do pacote, tags e branches padrão em clones isolados. Datas na tabela são dos commits. `git log`, `git show`, `git diff` e `git blame` separam o que foi publicado das alterações posteriores.

| Pacote, tag e fonte | Revisão do pacote | Branch observada e diferença |
| --- | --- | --- |
| [oxide-auth v0.6.1 e oxide-auth-async-v0.2.1](https://github.com/197g/oxide-auth/tree/16393da3456f7102fd71a8feb056d1ee3a2ebeaf) | 01/06/2024, sem `rust-version` declarado em ambos | [master, 31/01/2026](https://github.com/197g/oxide-auth/commit/0e3ef86d924aa5546dc3275d1d7269ea63edfaf1), inclui correções de testes de documentação |
| [openidconnect 4.1.0](https://github.com/ramosbugs/openidconnect-rs/tree/e20ddbb01ca68356f2979bc125f5613ab45b4e7e) | 26/10/2026, Rust 1.88 | [main, 05/12/2026](https://github.com/ramosbugs/openidconnect-rs/commit/9edc936b331641cf3e4841bd192c9268ad70e004), já contém a [mudança de rsa para 0.10](https://github.com/ramosbugs/openidconnect-rs/commit/b2ed575efc89cce89a7e6dfc8a51362d9fa98fd4) posterior à tag |
| [oauth2 5.0.0](https://github.com/ramosbugs/oauth2-rs/tree/f3424b4b2190c83c6d031fdc71eed2351d49e0df) | 20/01/2025, Rust 1.65 | [main, 22/02/2026](https://github.com/ramosbugs/oauth2-rs/commit/72ce74401c26eb4dc85dcbfde587bbcfc149e3ae), tag de outra crate, oauth2-reqwest |

O lockfile da composição preliminar resolve os quatro pacotes sem features ativas, conforme `cargo metadata --locked --format-version 1` e `cargo tree --locked --depth 2`. Desabilitar os padrões de openidconnect evita o cliente HTTP. Ele traz oauth2, rsa 0.9.10 e chrono 0.4.46. Oxide usa rust-argon2 2.1.0 e o mesmo chrono. A atualização em main não altera o lockfile. REQ-021 requer nova triagem da versão escolhida.

**REQ-020.** Oxide e oauth2 permitem MIT ou Apache-2.0. Openidconnect usa MIT. Para distribuição pela opção MIT, preservar avisos e termos de [Andreas Molzer](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/docs/LICENSE-MIT), [David Ramos](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/LICENSE) e [Alex Crichton](https://github.com/ramosbugs/oauth2-rs/blob/f3424b4b2190c83c6d031fdc71eed2351d49e0df/LICENSE-MIT). O [Readme do Oxide](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/Readme.md) separa as cópias de RFCs. Inventariar as dependências transitivas antes de distribuir.

## Onde o integrador intervém

O diagrama propõe um adaptador. Academy e Conf repetem a sequência com credenciais e tentativas distintas.

```mermaid
sequenceDiagram
    participant R as RP
    participant S as Sycorax
    participant O as oxide-auth
    participant B as PostgreSQL
    participant I as openidconnect
    R->>S: Via navegador, state, nonce, S256
    S->>O: Validar cliente, URI e escopos
    O-->>S: Pedido pendente
    S->>S: Completar MFA e decidir consentimento
    alt Recusa com retorno validado
        S-->>R: access_denied e state via navegador
    else Aprovação
        S->>B: Vincular código ao grant, URI literal e nonce
        S-->>R: Código e state via navegador
        R->>S: Basic, código, URI e verifier
        S->>O: Iniciar troca e autenticar cliente
        S->>B: Reservar código uma vez na transação
        S->>O: Grant recuperado e verificação S256
        O-->>S: Issue com contexto preservado
        S->>I: Assinar para o cliente com nonce e auth_time
        S->>B: Confirmar emissão e consumo
        S-->>R: Resposta tipada após confirmação
    end
```

| Requisitos | Comportamento observado | Responsabilidade e prova pendente |
| --- | --- | --- |
| REQ-001, 002, 016–018 | [Pending](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/code_grant/authorization.rs#L432) guarda campos privados. `deny` produz erro de redirecionamento. `authorize` forma grant com dez minutos. | Conservar transação própria durante MFA e revalidar ao retomar. Tratar prompt, idade, sessão central e saída no Sycorax. Definir prazo menor no armazenamento se necessário. |
| REQ-004, 005, 007, 008 | [ClientMap](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/primitives/registrar.rs#L780) admite URI omitida e `negotiate` devolve sempre o escopo padrão. | Implementar Registrar para exigir URI, autenticar ambos os clientes separadamente e restringir os escopos ao pedido admitido e aprovado. O RP compara state. |
| REQ-006, 009–011 | [AccessToken::advance](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/code_grant/accesstoken.rs#L284) consulta o grant antes da extensão e compara URLs já processadas. [Authorizer::extract](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth-async/src/primitives.rs#L10) é contrato assíncrono. | Comparar a URI original também na troca. Guardar nonce e hora em [Extensions](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/primitives/grant.rs#L43). Aplicar `Pkce::required()` nas duas etapas e transportar o contexto restante em `Input::Extended`. Provar atomicidade entre processos. |
| REQ-011–014 | [BearerToken](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/code_grant/accesstoken.rs#L589) restringe acesso aos campos. `Output::Issue` ainda fornece o grant. | Montar [CoreIdToken e CoreTokenResponse](https://docs.rs/openidconnect/4.1.0/openidconnect/#openid-connect-provider-server-interface) a partir da mesma emissão e só responder após sucesso. Manter papéis no RP. |
| REQ-003, 013, 015, 019 | [ProviderMetadata](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/src/discovery/mod.rs#L150) e [UserInfoClaims::new](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/src/user_info.rs#L291) oferecem tipos. | Expor endpoints HTTPS, declarar S256 por metadados adicionais, manter chaves públicas sobrepostas, autorizar UserInfo, restringir atributos ao sujeito e operar revogação. |

## Erros e evidência independente

**Ponto de atenção.** [recovered](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/code_grant/accesstoken.rs#L396) retorna `Error::invalid()` quando falta o grant. O padrão em [AccessTokenError::default](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/code_grant/error.rs#L237) é `invalid_request`. Ao detectar código desconhecido ou consumido, o adaptador deve mapear a condição para `invalid_grant` conforme [RFC 6749 §5.2](https://www.rfc-editor.org/rfc/rfc6749.html#section-5.2). Preservar distinção entre falha de protocolo e indisponibilidade do banco.

Testes inspecionados estaticamente incluem [verificador correto e errado](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/endpoint/tests/pkce.rs#L142), [URI literal divergente](https://github.com/197g/oxide-auth/blob/16393da3456f7102fd71a8feb056d1ee3a2ebeaf/oxide-auth/src/endpoint/tests/authorization.rs#L166), [resposta com ID token](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/src/id_token/tests.rs) e [assinatura](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/src/core/jwk/tests.rs#L794). A [suíte de RP](https://github.com/ramosbugs/openidconnect-rs/blob/e20ddbb01ca68356f2979bc125f5613ab45b4e7e/tests/rp_certification_code.rs) cobre o cliente. A conformidade do servidor composto segue pendente.

**Critério para avançar.** Se a troca exigir acessar campos privados ou reprocessar JSON de uma resposta pronta, reduzir o escopo do reaproveitamento. Mesmo com sucesso na emissão, demonstrar consumo durável e reprodução dos erros antes de comparar operação.

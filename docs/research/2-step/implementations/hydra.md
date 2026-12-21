# IMPL-003 · Ory Hydra como serviço separado

[Comparação](../README.md) · [Requisitos](../../1-step/requirements-matrix.md)

**Hipótese.** A He4rt pode manter cadastro e MFA no Sycorax e delegar a emissão ao Hydra. O custo adicional mais relevante é coordenar as sessões do ID, do motor e dos produtos. A investigação abaixo é estática. A execução com os dois clientes e o banco continua necessária.

## Revisão identificada

Em 21/12/2026, `git ls-remote` mostrou [v2.3.0](https://github.com/ory/hydra/releases/tag/v2.3.0) como maior tag estável numérica encontrada. A tag aponta para [ee8c339ddada3a42529c0416897abc32bad03bbb](https://github.com/ory/hydra/tree/ee8c339ddada3a42529c0416897abc32bad03bbb), de 17/01/2025. O [manifesto](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/go.mod) declara Go 1.22, toolchain 1.22.5, Fosite 0.49.0 e pgx 5.6.0. Operar como binário separado evita uma dependência Rust e exige fixar também o digest da imagem usada no ensaio.

O [master observado em 4174065](https://github.com/ory/hydra/blob/4174065ffb052799890f7480f5360a877a67ffc1/go.mod), de 29/07/2026, declara Go 1.26. Seu [handler](https://github.com/ory/hydra/blob/4174065ffb052799890f7480f5360a877a67ffc1/oauth2/handler.go#L28) importa Fosite dentro do módulo Hydra. Isso altera a origem rastreada nas atualizações. A revisão de `git log`, `show` e `blame` foi limitada a clones rasos. Não extrapolar o estado da branch para a tag.

## Contrato e responsabilidade

```mermaid
sequenceDiagram
    participant RP as Academy ou Conf
    participant H as Hydra
    participant S as Sycorax
    RP->>H: Autorizar com state, nonce e desafio S256
    H-->>S: Navegador leva login_challenge
    S->>H: Consultar solicitação pela API privada
    S->>S: Provar identidade e concluir MFA
    S->>H: Aceitar login com sujeito estável
    H-->>S: Navegador leva consent_challenge
    S->>H: Consultar pedido e aprovar escopos ou recusar
    alt Recusa de pedido válido
        H-->>RP: Erro e state pelo navegador
    else Aprovação
        H-->>RP: Código e state pelo navegador
        RP->>H: Autenticação do cliente, código e verifier
        H-->>RP: Access token e ID token com nonce
    end
```

A sequência abrevia os retornos intermediários ao Hydra. O frontend segue o destino fornecido pelo motor após cada decisão. O backend acessa a API administrativa por canal privado autenticado. A [documentação de implantação](https://www.ory.com/docs/hydra/self-hosted/quickstart) distingue as portas pública 4444 e administrativa 4445. Restringir a segunda ao adaptador. Não expor administração de clientes, consentimentos ou chaves no proxy público.

| REQ | Observação no código v2.3.0 | Trabalho da He4rt |
| --- | --- | --- |
| 001–002, 007 | [Registro dos handlers administrativos](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/consent/handler.go#L50-L69) permite consultar, aceitar e recusar login e consentimento. | Validar o desafio por tentativa, vincular a quem completou MFA e conceder somente a interseção dos escopos. Rever a conta suspensa mesmo no SSO. |
| 003–006, 011 | [oAuth2Authorize](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/oauth2/handler.go#L1067-L1158) passa pelo provedor OAuth e pela estratégia de consentimento. Copia nonce, sujeito e hora da autenticação para as claims. [Configuração PKCE](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/spec/config.json#L1038-L1052) distingue todos os clientes dos públicos. [Plain desabilitado](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/fositex/config.go#L133-L135). | Ativar `oauth2.pkce.enforced` para os dois clientes confidenciais. Validar retorno exato, rejeição sem desafio, URI desconhecida sem redirecionamento e state por aba. |
| 008–010 | [oauth2TokenExchange](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/oauth2/handler.go#L955) chama o provedor. O [Persister SQL](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/persistence/sql/persister_oauth2.go#L339-L367) implementa criação, leitura e invalidação da sessão do código. | Repetir troca concorrente entre duas réplicas com PostgreSQL. A existência dos métodos não demonstra atomicidade do fluxo completo. |
| 012–015 | [SetRoutes](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/oauth2/handler.go#L78-L107) registra Discovery e UserInfo. [discoverJsonWebKeys](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/jwk/handler.go#L58-L125) publica o conjunto de chaves. | Manter apenas sub no UserInfo do piloto. Nos RPs, validar claims, restringir algoritmos, testar rotação e autorizar ações localmente. |
| 016–019 | [DefaultStrategy](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/consent/strategy_default.go#L197-L212) trata login silencioso sem sessão. [forwardConsentRequest](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/consent/strategy_default.go#L567-L585) trata ausência de consentimento em modo silencioso. | Exercitar prompt, max_age, troca de conta e encerramento da sessão do ID e do Hydra. Medir quanto tempo as sessões locais sobrevivem. |

## Evidências, manutenção e descarte

- **Testes upstream lidos.** [TestAuthCodeWithDefaultStrategy](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/oauth2/oauth2_auth_code_test.go#L223) verifica o nonce e cobre [erros de cliente e escopo](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/oauth2/oauth2_auth_code_test.go#L609-L622). [TestGetLoginRequestWithDuplicateAccept](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/consent/handler_test.go#L236) trata repetição da decisão de login. Esse caso difere de repetir a troca do código.
- **REQ-020.** Ory Corp e [autores](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/AUTHORS) publicaram a revisão sob [Apache-2.0](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/LICENSE). Usar contrato HTTP e verificar separadamente a imagem, componentes e avisos redistribuídos. A licença da tag não concede recursos comerciais.
- **REQ-021.** A [política da tag](https://github.com/ory/hydra/blob/ee8c339ddada3a42529c0416897abc32bad03bbb/SECURITY.md#L42-L53) restringe correções de segurança à última versão e não oferece SLA na modalidade Apache. Confirmar a revisão suportada antes do piloto. O [registro da OpenID Foundation](https://openid.net/certification/certified-openid-providers-profiles/) identifica Hydra v1.0.0 em 2018. Essa evidência não certifica a v2.3.0 ou a configuração He4rt.
- **Decisão proposta.** Manter como alternativa operacional se os motores Rust exigirem manutenção interna excessiva. Orçar processo adicional, isolamento de rede, migrações e recuperação do banco do motor, rotação de segredos e conciliação de clientes. Uma migração exige preservar emissor e vínculo por sujeito, decidir o destino de tokens vigentes e testar nova autenticação. Impedir adoção se não houver responsável pelo ciclo de atualização e pelas falhas entre o ID e a API privada.

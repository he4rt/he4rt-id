# Arquitetura proposta para o He4rt ID

> **Registro histórico.** Para a situação em 22/12/2026, consulte o [plano das fases 4 a 8](roadmap.md) e as [evidências do piloto](review-rounds.md).

[Escopo](../1-step/scope.md) · [Matriz normativa](../1-step/requirements-matrix.md) · [Resultados experimentais](../3-step/results-matrix.md)

**Decisão de produto.** A He4rt mantém uma conta por pessoa. A Academy e a Conf usam essa identidade para iniciar sessões próprias. Só a Academy decide quem pode publicar cursos. Só a Conf decide quem pode publicar palestras.

**Proposta técnica.** Preservar essa fronteira qualquer que seja o motor. A próxima prova combina [Authkestra 0.16.1](../2-step/implementations/authkestra.md) e o Sycorax em uma cópia apenas com PostgreSQL. A [compilação da cópia](../3-step/experiments/EXP-005/README.md) ainda deixa em aberto a montagem do servidor, a retomada do MFA e a continuidade de UserInfo. O piloto e os domínios públicos continuam pendentes.

## Componentes e dependências

As setas contínuas indicam dependências Rust propostas. A linha tracejada indica a fronteira HTTP.

```mermaid
flowchart TB
    R["Academy e Conf"] -. OIDC .-> S["server"]
    S --> A["app · configuração e rotas de protocolo"]
    S --> P["panel-app · entrada e conta"]
    S --> I["panel-id · autorizações e acessos"]
    S --> D["panel-developers · console futuro"]
    S --> M["panel-admin · operação interna"]
    P --> C["accounts"]
    P --> O["identity-provider"]
    I --> O
    D --> O
    M --> C
    A --> C
    A --> O
    A --> T["integration-authkestra · candidato"]
    T --> O
    T --> L["authkestra-op e store PostgreSQL"]
    O --> C
```

| Responsabilidade | Onde fica e por quê |
| --- | --- |
| Autenticação | Reusar `accounts` para usuário, credenciais, passkeys e fatores. Manter as telas de `panel-app/account` e a descoberta de autenticação existente. Em `id.he4rt.dev`, cadastro direto abre a central sem equipe. Adaptar o destino depois de senha, cadastro e MFA. O [HOST](../2-step/implementations/sycorax.md) hoje envia a pessoa à criação de equipe. |
| Autorização OIDC | Criar `crates/domains/identity-provider` para registros de clientes, sujeitos, tentativas, concessões e política de emissão. Esses objetos têm prazos e revogações independentes da conta. Consultar somente a API pública de `accounts`. O domínio recebe fatos da autenticação completa, sem cookies, respostas HTTP ou tipos do fornecedor. |
| Interação | Propor o grupo **Identity** (`identity`) para reunir autorizações e acessos concedidos de `panel-id`. Manter login e ajustes pessoais em `account`. O painel de ID atende à pessoa que decide compartilhar dados. Só criar painel separado quando houver rotas e público próprios. Antes disso a prova pode usar uma seção autenticada fora de `require_team`. |
| Cadastro de aplicações | Começar com dois clientes registrados manualmente. Reservar `developers.he4rt.dev` e `panel-developers` para publicadores, com sessão própria via OIDC, verificação de propriedade, retornos e rotação de credenciais. Restringir `panel-admin` à operação interna. Nenhum painel importa outro. |
| Motor | Definir o contrato em `identity-provider/src/contracts`. O adaptador `integration-authkestra` implementa o contrato com APIs públicas para autorização, troca e validação. Traduz decisões e dados mínimos. O domínio não importa o adaptador. Usar uma única implementação por configuração. |

Na base `8c6790c`, [app::configure](../../../src/app.rs#L7) monta guard, providers e rotas. Ali selecionar o adaptador e registrar os endpoints de protocolo de `src/routes/`. Em [server::main](../../../crates/server/src/main.rs#L7), registrar painéis por feature e manter builds isolados. Seguir as [regras de dependências](../../../.ai/rules/architecture.md) e [contratos](../../../.ai/rules/integrations.md). Se o motor virar [serviço separado](../2-step/implementations/hydra.md), encaminhar as rotas públicas do emissor ao serviço e manter a API administrativa em rede privada. Revalidar as sessões e a custódia das concessões nessa variante.

## Endereços e contrato público

Fixar previamente `https://id.he4rt.dev` como emissor proposto e origem das passkeys. Homologação usa outra origem, clientes e chaves. O registro de cada produto contém retornos HTTPS exatos por ambiente. O console de desenvolvedores não é emissor.

| Operação | Publicação proposta | Contrato |
| --- | --- | --- |
| Discovery | `GET /.well-known/openid-configuration` | Esse sufixo decorre de [Discovery 1.0 §4](https://openid.net/specs/openid-connect-discovery-1_0.html#ProviderConfig) para o emissor sem caminho. O RP verifica a igualdade exata de `issuer`. |
| Chaves | `GET /jwks.json` | Publicar só as chaves públicas por `kid`. |
| Autorização | `GET` ou `POST /authorize` | Receber o pedido do RP, validar parâmetros antes de reduzi-los a um mapa e avaliar sessão e interação. Cliente ou retorno inválido termina no ID. |
| Troca | `POST /token` | Autenticar o backend por `client_secret_basic`. Conferir prazo, cliente, retorno e verifier. Exigir consumo único. Responder em JSON sem cache. |
| Perfil mínimo | `GET` ou `POST /userinfo` | Aceitar access token válido destinado ao recurso e autorizado para `openid`. Retornar somente `sub`. O RP descarta resposta com sujeito divergente. |
| Entrada e controle local | `/register`, `/login`, central, consentimento e saída | Fluxo web com proteção CSRF nas alterações. Retirar uma concessão na central é ação local. Adiar o endpoint de revogação padronizado e o logout coordenado até haver suporte testado. |

Os demais caminhos são escolhas de publicação. Anunciar em Discovery as URLs absolutas de `authorization_endpoint`, `token_endpoint`, `userinfo_endpoint` e `jwks_uri`. Limitar o perfil a `code`, `authorization_code`, `openid`, S256, Basic, sujeito `public` e RS256. Anunciar os atributos efetivamente suportados, incluindo `nonce` e `auth_time`. Deixar cadastro dinâmico e refresh fora da oferta. O [EXP-006](../3-step/experiments/EXP-006/README.md) validou documentos ajustados. Repetir no servidor real, inclusive os métodos HTTP, limites e erros, antes de afirmar compatibilidade.

## Uma autorização entre duas abas

```mermaid
sequenceDiagram
    participant N as Navegador
    participant R as Backend do produto
    participant I as He4rt ID
    participant C as Contas
    participant P as Persistência do provedor
    N->>R: Entrar com He4rt
    R->>R: Guardar state, nonce e verifier desta aba
    R-->>N: Redirecionar com desafio S256
    N->>I: Cliente, URI, openid, state, nonce e desafio
    I->>I: Validar pedido e criar tentativa interna
    opt Sessão insuficiente e interação permitida
        I->>C: Solicitar cadastro ou login e fatores exigidos
        C-->>I: Conta, prova completa e auth_time
        I->>I: Renovar sessão e retomar só esta tentativa
    end
    alt Falta interação e prompt é none
        I-->>N: Retorno validado com erro e state, sem tela
    else Recusa
        I-->>N: Retorno validado com access_denied e state
    else Autenticação e compartilhamento aprovados
        I->>P: Registrar concessão e código vinculado
        I-->>N: Redirecionar com código e state
        N->>R: Entregar ao callback cadastrado
        R->>R: Conferir e consumir state
        R->>I: Basic, código, retorno e verifier
        I->>P: Garantir uso único e verificar vínculos
        I-->>R: ID token e access token
        R->>R: Validar identidade e consultar política local
        R-->>N: Sessão local se permitido
    end
```

- O ID guarda uma referência opaca por tentativa, ligada ao navegador e à conta após a prova. Preservar as outras tentativas válidas ao regenerar a sessão. Mudança de conta exige reavaliação. Expiração ou vínculo inválido exige reinício. O [EXP-003](../3-step/experiments/EXP-003/README.md) separou o navegador com MFA simulado dos testes de TOTP real. Ainda falta uni-los.
- Tratar `prompt=none` antes do redirecionamento ao login. `prompt=login` e `max_age=0` exigem prova nova. Registrar sua conclusão na tentativa para evitar repetição indefinida e devolver `auth_time` real quando solicitado. SSO preserva esse horário. Respeitar consentimento e seleção de conta conforme [REQ-016/017](../1-step/requirements-matrix.md).
- Nos dois produtos, validar `state` inclusive em erros. No sucesso conferir assinatura RS256, emissor, audiência única, `azp` se presente, validade, nonce e idade exigida. Cada RP usa um novo código e mantém cookie próprio restrito ao host, Secure e HttpOnly. A saída do ID impede novo SSO silencioso. Cada RP encerra sua própria sessão.

## Modelo lógico e posse dos dados

O diagrama descreve relações lógicas. O vínculo tracejado atravessa serviços pelo contrato OIDC, sem chave estrangeira entre bancos.

```mermaid
erDiagram
    CONTA ||--o{ CREDENCIAL : possui
    CONTA ||--o{ SESSAO_ID : autentica
    CONTA ||--o| SUJEITO : possui
    CLIENTE ||--|{ RETORNO : registra
    CLIENTE ||--o{ TENTATIVA : inicia
    SUJEITO o|--o{ TENTATIVA : conclui
    SUJEITO ||--o{ CONCESSAO : autoriza
    CLIENTE ||--o{ CONCESSAO : recebe
    TENTATIVA ||--o| CODIGO : produz
    CONCESSAO ||--o{ CODIGO : limita
    SUJEITO ||..o{ VINCULO_LOCAL : identifica
    USUARIO_LOCAL ||--o{ VINCULO_LOCAL : associa
    USUARIO_LOCAL ||--o{ SESSAO_LOCAL : abre
    USUARIO_LOCAL ||--o{ PAPEL_LOCAL : recebe
```

| Dono | Estado e invariantes propostos |
| --- | --- |
| Contas e sessão web do ID | Senha protegida, chaves públicas das passkeys, fatores, estado da conta e sessões centrais. Conservar o segredo do autenticador sob controle da pessoa quando aplicável. |
| Provedor | `sub` opaco, estável e jamais reatribuído. Registro de cliente com hash do segredo, escopos permitidos e URIs exatas. Tentativa com prazo, correlação e desafio. Concessão com escopos aprovados, origem da decisão, versão e retirada. Aplicar política prévia para internos. Exigir nova aprovação explícita ao ampliar dados de terceiros e decidir antes se haverá sujeitos por setor. |
| Motor sob responsabilidade do ID | Código vinculado à mesma tentativa, cliente, concessão, URI, nonce, desafio e prazo. Expirar tentativas, limitar retenção e projetar apenas os campos permitidos, inclusive em estruturas aninhadas. Uma troca recusada após consumo requer nova autorização. |
| Cada produto | Segredo do cliente sob custódia do backend, tentativa local, vínculo único por `(iss, sub)`, perfil, sessões, equipes e papéis. Bloqueio local prevalece. Nunca unir contas por e-mail nem transportar `is_admin`, equipes ou permissões nos tokens. |

Manter migrations da He4rt em `database/`. Validar o esquema próprio do adaptador separadamente, com um só escritor por conjunto de tabelas. O [EXP-002](../3-step/experiments/EXP-002/README.md) demonstrou consumo atômico do código em PostgreSQL. Ainda é preciso provar consistência entre concessão, consumo e emissão se o processo cair. Em resultado incerto, iniciar nova tentativa e reconciliar a anterior antes de liberar acesso.

## Operação e manutenção propostas

- **Plataforma de identidade** acompanha versões, correções, compatibilidade e testes dos clientes. Reusar bibliotecas publicadas e adaptar a fronteira com o Sycorax. Manter próprios o consentimento e o ciclo das tentativas. Descartar a importação integral de servidores, telas administrativas e controles de equipe. Engenharia de distribuição confere licenças, avisos e origem a cada atualização no [inventário](../2-step/repositories.md).
- **Segurança e operação** custodiam as chaves privadas fora do banco de contas e dos logs. Pré-publicar a nova pública, garantir propagação, mudar assinatura e conservar a verificação das duas gerações até a última expiração mais tolerância. Exigir continuidade em todos os RPs e réplicas de UserInfo. O [EXP-004](../3-step/experiments/EXP-004/README.md) falhou nesse segundo ponto. Antecipar a prova de validação do recurso antes da interação no [plano](implementation-plan.md).
- **ID e produtos** bloqueiam novas emissões e trocas ligadas a contas suspensas ou concessões retiradas. Invalidar sessões centrais na suspensão e medir separadamente acesso residual em UserInfo e nas sessões locais. Aprovar com os produtos o prazo máximo e a forma de propagação antes da operação real. O TTL do laboratório não define esse prazo.
- **Operação** registra instante, cliente, referência interna pseudonimizada, resultado e motivo para decisão, troca, reuso, revogação e rotação. Excluir segredos, cookies, códigos, tokens e parâmetros brutos dos logs. Definir acesso e retenção dos registros antes de coletar dados reais.

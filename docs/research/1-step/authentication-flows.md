# Uma conta, três sessões

[Escopo](scope.md) · [Matriz de requisitos](requirements-matrix.md)

**Modelo proposto para o piloto.** Academy e Conf são clientes web confidenciais com backends separados. O navegador leva a pessoa entre origens HTTPS. Cada servidor controla seu próprio cookie e seu prazo de sessão. O He4rt ID decide se a autenticação satisfaz o pedido. Cada produto decide o acesso local.

Os diagramas descrevem o comportamento a validar. A [matriz](requirements-matrix.md) separa o que decorre dos padrões e o que escolhemos para a He4rt. Os nomes das operações representam funções lógicas. Os clientes descobrem as URLs do protocolo a partir do emissor configurado.

## 1. Cadastro direto

Sem uma autorização em andamento, o destino é a própria conta. A criação da identidade independe de equipe, matrícula ou vínculo com um cliente.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant I as He4rt ID
    N->>I: Abrir cadastro direto
    I-->>N: Formulário da conta
    N->>I: Enviar dados e prova CSRF
    alt Dados inválidos
        I-->>N: Corrigir formulário sem abrir sessão autenticada
    else Conta criada
        I->>I: Completar as verificações aplicáveis
        I->>I: Renovar sessão e registrar autenticação
        I-->>N: Abrir central da conta no próprio ID
    end
```

**Política local.** Nenhum cliente recebe código nesse caminho. O ID ignora destinos externos arbitrários. Um segundo fator pendente impede o uso da sessão para autorizações. Criar uma conta também não comprova posse do endereço de e-mail.

## 2. Primeiro acesso pela Academy

O cliente solicita `response_type=code` e `scope=openid`. A Academy gera um `state`, um `nonce` e um `code_verifier` novos por tentativa. Guarda esses valores no backend, associados ao navegador, ao cliente, ao emissor esperado e ao retorno registrado. A solicitação inicial leva o `state`, o `nonce` e o desafio S256 derivado do verificador. O verificador permanece no backend até a troca.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as Academy
    participant I as He4rt ID
    N->>A: Entrar com He4rt
    A->>A: Criar tentativa A
    A-->>N: Redirecionar para autorização
    N->>I: Cliente A, retorno, state, nonce e desafio S256
    I->>I: Validar cliente, retorno exato, escopos e pedido
    I-->>N: Login ou cadastro
    N->>I: Autenticar no ID
    opt Segundo fator exigido
        I-->>N: Solicitar prova vinculada à tentativa
        N->>I: Completar desafio
    end
    I->>I: Renovar sessão e retomar autorização A
    I->>I: Conferir permissão de compartilhar os dados
    I-->>N: Redirecionar ao retorno registrado com code e state
    N->>A: Apresentar code e state
    A->>A: Validar e consumir tentativa A
    A->>I: Trocar código com autenticação do cliente, retorno e verifier
    I->>I: Validar vínculos e garantir uso único
    I-->>A: ID token e access token
    A->>A: Validar identidade, vínculo e acesso local
    A-->>N: Renovar sessão local e abrir destino interno autorizado
```

**Duas tentativas distintas.** O cliente relaciona o retorno à tentativa pelo `state`. O ID controla a continuação interna do login por referência própria. A referência aponta para uma solicitação validada, com prazo e vínculo à sessão. Ao regenerar a sessão durante o MFA, preserve as tentativas válidas separadamente. Se a conta mudar, reavalie o pedido antes da emissão. Uma tentativa expirada exige reinício. Não aceite um endereço de retorno livre no formulário de MFA.

**Verificação no backend.** Confira algoritmo permitido, assinatura pelas chaves do emissor esperado, `iss`, `aud`, `azp` quando aplicável, validade temporal e `nonce` da tentativa. Se a validação falhar, encerre a tentativa sem abrir sessão local. Aplique o mesmo cuidado ao negar acesso a uma conta bloqueada no produto.

| Artefato | Onde nasce e quem o usa | Limite |
| --- | --- | --- |
| Código | O ID entrega via navegador ao retorno registrado | Troca única pelo cliente vinculado. Não identifica sozinho a pessoa. |
| ID token | O ID entrega ao backend do cliente | Permite autenticar a pessoa perante a audiência prevista. Nenhuma role de negócio deriva dele. |
| Access token | O ID entrega ao backend para recursos autorizados | Se consultar UserInfo, valide o mesmo `sub` do ID token antes de usar os atributos. |
| Cookie | Cada servidor o emite para o navegador | Sessão restrita ao host emissor, com `Secure`, `HttpOnly` e política `SameSite` testada no retorno. |

Fundamentos em [RFC 9700 §2.1.1](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1.1), [RFC 7636 §4](https://www.rfc-editor.org/rfc/rfc7636.html#section-4), [OIDC Core 1.0 §3.1.3.7](https://openid.net/specs/openid-connect-core-1_0.html#IDTokenValidation) e [§5.3.2](https://openid.net/specs/openid-connect-core-1_0.html#UserInfoResponse). A combinação obrigatória de `state`, `nonce` e S256 é a política proposta para ambos os clientes.

## 3. Acesso à Conf por SSO

O login único reutiliza a autenticação no ID. A Conf inicia sua própria autorização com novos valores de correlação, credenciais e URI cadastrada. A Academy não participa dessa troca.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant C as Conf
    participant I as He4rt ID
    N->>C: Entrar na Conf
    C-->>N: Nova tentativa C
    N->>I: Pedido da Conf e cookie do ID
    I->>I: Avaliar sessão, prompt, max_age e concessão
    alt A interação é necessária e prompt=none
        I-->>N: Retorno da Conf com erro e state
        N->>C: Encerrar tentativa sem sessão nova
    else Autenticação e autorização satisfeitas
        I-->>N: Retorno da Conf com novo código e state
        N->>C: Entregar retorno C
        C->>I: Trocar código após validar tentativa
        I-->>C: Tokens para C
        C->>C: Validar identidade e aplicar política local
        C-->>N: Abrir como participante ou negar acesso local
    end
```

Quando a interação é permitida, o ID pede as provas ou o consentimento necessários antes de retornar sucesso. O cliente mantém uma chave local única por `(iss, sub)`. Nome, username e e-mail podem mudar. Uma coincidência de e-mail não autoriza fusão de contas. Um identificador por setor pode diferir entre aplicações. Veja [OIDC Core §5.7](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability) e [§8](https://openid.net/specs/openid-connect-core-1_0.html#SubjectIDTypes).

| Pedido | Comportamento a testar |
| --- | --- |
| `prompt=none` | Nenhuma interface. Se faltar autenticação ou consentimento, devolver o erro correspondente. Recusar a combinação de `none` com outro valor. |
| `prompt=login` ou `max_age=0` | Exigir autenticação ativa na política do piloto. Se impossível, encerrar com erro. |
| `max_age` positivo | Se o tempo desde a última autenticação ativa exceder o limite, solicitar nova prova ou devolver erro sem interface com `prompt=none`. Incluir `auth_time` no ID token quando houver `max_age`. |
| `prompt=consent` | Pedir nova decisão de compartilhamento. Uma aprovação antiga não substitui essa etapa no piloto. |

O instante de emissão `iat` pode mudar a cada troca. O `auth_time` registra a autenticação real. Consulte [OIDC Core §3.1.2.1](https://openid.net/specs/openid-connect-core-1_0.html#AuthRequest) e [§3.1.2.6](https://openid.net/specs/openid-connect-core-1_0.html#AuthError).

## 4. Recusa de aplicativo externo

**Cenário de expansão.** A classificação do cliente vem do registro controlado pela He4rt. A tela do ID apresenta o responsável, o domínio validado e os atributos solicitados. Um cliente externo não pode se declarar interno.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant X as Aplicativo externo
    participant I as He4rt ID
    N->>X: Entrar com He4rt
    X-->>N: Iniciar autorização
    N->>I: Apresentar pedido
    alt Cliente desconhecido ou retorno divergente
        I-->>N: Mostrar erro no ID sem redirecionar
    else Pedido válido e pessoa autenticada
        I-->>N: Pedir consentimento para os atributos
        N->>I: Recusar com proteção CSRF
        I->>I: Encerrar tentativa sem ampliar concessões
        I-->>N: Retorno registrado com access_denied e state
        N->>X: Entregar erro
        X->>X: Validar state e encerrar tentativa
    end
```

A recusa não produz código, vínculo ou sessão nova no cliente. Se já havia uma concessão, negar uma ampliação preserva a anterior por política local. O erro só retorna por uma URI validada. Veja [RFC 6749 §4.1.2.1](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1.2.1) e [RFC 9700 §2.1](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1).

## 5. Encerramento e acesso residual

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as Academy
    participant I as He4rt ID
    participant C as Conf
    N->>A: Sair da Academy
    A->>A: Invalidar sessão A
    A-->>N: Expirar cookie A
    N->>I: Sair do He4rt ID neste navegador
    I->>I: Invalidar sessão central
    I-->>N: Expirar cookie do ID
    N->>C: Abrir página da Conf
    alt Sessão C válida e permitida
        C-->>N: Manter acesso local
    else Sessão expirada ou invalidada
        C-->>N: Exigir nova autorização
    end
```

**Decisão em aberto.** Medir o intervalo entre suspensão central e última resposta local autorizada. O produto deve especificar um limite antes de prometer saída global. Revogar tokens ou consentimento não apaga por si só uma sessão mantida por outro servidor. Se houver logout iniciado pelo cliente, validar a legitimidade do pedido e o destino pós-saída previamente registrado. Veja [RFC 7009 §2.1](https://www.rfc-editor.org/rfc/rfc7009.html#section-2.1) e [RP-Initiated Logout 1.0 §3](https://openid.net/specs/openid-connect-rpinitiated-1_0.html#RedirectionAfterLogout).

## 6. Estados do código

```mermaid
stateDiagram-v2
    [*] --> Pendente
    Pendente --> Encerrado: recusa, erro ou expiração
    Pendente --> Emitido: identidade e aprovação confirmadas
    Emitido --> Expirado: prazo vencido
    Emitido --> Consumido: troca válida e atômica
    Emitido --> Invalidado: invalidação pelo provedor
    Consumido --> [*]
    Expirado --> [*]
    Invalidado --> [*]
    Encerrado --> [*]
```

Em estado pendente ainda não há código. A rejeição de uma troca inválida nunca pode gerar tokens para o solicitante. Registrar no laboratório se o motor invalida o código também nessa falha. Um código consumido não volta ao estado emitido. Em caso de reuso, o provedor recusa a nova troca e deve procurar revogar tokens já emitidos com esse código quando possível, conforme [RFC 6749 §4.1.2](https://www.rfc-editor.org/rfc/rfc6749.html#section-4.1.2).

Para testar a fronteira de persistência, use duas instâncias com o mesmo banco e controle o início das duas requisições. Registre separadamente a quantidade de emissões e a validade posterior dos tokens. Essas duas medidas distinguem uso único de tratamento de reuso.

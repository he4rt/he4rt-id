# Quanto trabalho fica com a He4rt?

Cada coluna de implementação referencia sua ficha de código com revisão, arquivo, símbolo, dependências e testes inspecionados. Cruze cada linha com o [requisito e seu teste](../1-step/requirements-matrix.md). A [ficha HOST](implementations/sycorax.md) identifica responsabilidades compartilhadas pelo starter. O [inventário](repositories.md) fixa licenças e revisões. As células são resultados de inspeção, ainda sem prova de execução nesta fase.

| Requisito | [IMPL-001 · Authkestra](implementations/authkestra.md) | [IMPL-002 · Composição](implementations/composition.md) | [IMPL-003 · Hydra](implementations/hydra.md) |
| --- | --- | --- | --- |
| REQ-001 | HOST fornece Identity sem equipe | HOST resolve dono da concessão | HOST resolve desafio de login |
| REQ-002 | Retomar pedido após MFA no HOST | Persistir interação e vincular tentativa | Correlacionar desafio e sessão local após MFA |
| REQ-003 | Ajustar capacidades de OidcDiscovery | Construir ProviderMetadata e extensões | Configurar issuer e proxy público |
| REQ-004 | Validar antes da UI, conferir DirectError | Preservar URI literal além da URL parseada | Verificar registro exato no serviço |
| REQ-005 | Validar state no RP e vincular pedido no HOST | Adaptador conserva state, RP valida | RP valida state, HOST conserva desafio |
| REQ-006 | Handler exige S256 | Habilitar Pkce::required nas duas etapas | Configurar exigência também para confidenciais |
| REQ-007 | Decisão explícita antes de handle_authorize | Implementar negociação e recusa | Decisão via API privada, política no HOST |
| REQ-008 | Fixar método na ClientRegistration | Implementar Registrar persistente | Configurar método por cliente |
| REQ-009 | Conferir consumo antecipado no erro | Comparar URI original e prazo no armazenamento | Persistência e validação no motor |
| REQ-010 | Validar SqlxOpStore com réplicas | Criar consumo atômico e mapear erros | Validar concorrência da tag implantada |
| REQ-011 | Transportado no código | Extensão privada até Output::Issue | Teste da estratégia padrão cobre nonce |
| REQ-012 | Emissão pelo engine, validar RP independente | Montar CoreIdToken a partir do grant | Validar claims do serviço no RP |
| REQ-013 | Fornecer histórico de chaves ao JWKS | Operar chaveiro, publicação e transição | Operar chaves no motor e ensaiar troca |
| REQ-014 | Projetar Identity mínima, conferir objetos aninhados | Construir claims por lista permitida | Definir subject e atributos na decisão |
| REQ-015 | Inspecionar resposta de handle_userinfo | Implementar endpoint e autorização | Configurar atributos da concessão |
| REQ-016 | HOST deve concluir interação sem repetir login | Construir tratamento de prompt | Coordenar skip com política de autenticação |
| REQ-017 | Fornecer instante real e testar max_age=0 | Guardar auth_time e decidir atualidade | Conferir decisão entre motor e login |
| REQ-018 | HOST controla SSO e saída | HOST controla SSO e saída | Conciliar sessão do motor com a do HOST |
| REQ-019 | Projetar suspensão e medir sessões residuais | Implementar revogação e distribuição | Coordenar revogação do motor com os RPs |
| REQ-020 | MIT ou Apache-2.0, revisar grafo SQLx | MIT e licenças alternativas, revisar grafo final | Apache-2.0 na tag, auditar imagem e edição |
| REQ-021 | Auditar engine, store e conformidade do conjunto | Manter integração, monitorar divergência de versões | Confirmar versão suportada e repetir suíte na configuração real |

## Estratégia e condições para mudança

| Caminho | Forma de reuso | Trabalho recorrente | O que muda a escolha |
| --- | --- | --- | --- |
| IMPL-001 | Dependências fixadas e adaptador de conta | **Médio**. Acompanhar formatos de identidade, store, migrações e chaves. | Se exigir alterações privadas para consentimento, MFA ou persistência, reavaliar interfaces antes de aceitar um fork. |
| IMPL-002 | Primitivas públicas e composição própria | **Alto**. Manter interação, erros, persistência, publicação de metadados e contrato OIDC. | Se as interfaces do primeiro caminho forem insuficientes, comparar o custo de assumir essa orquestração. |
| IMPL-003 | Integração HTTP privada | **Médio a alto**. Administrar serviço, rede, sincronização, segredos e dados duráveis. | Se ambos os caminhos Rust exigirem manter emissão ou armazenamento sem suporte adequado, validar esta alternativa primeiro. |

Os custos são inferências qualitativas baseadas nas responsabilidades identificadas. Não representam horas medidas. Nenhum código incorporado por cópia é necessário para a próxima experiência.

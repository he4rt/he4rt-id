# ADR-003 · continuidade e retirada de acesso

> **22/12/2026.** [Sessões](../../../../apps/id/test/sessions.mjs) e [Admin](../../../../apps/id/test/admin.mjs) exercitam a revogação por dispositivo, a saída global e a suspensão no piloto. A [medição operacional](../roadmap.md#5--preparar-a-operação) permanece em aberto.

> **Atualização do [EXP-007](../../3-step/experiments/EXP-007/README.md).** Duas réplicas com as chaves públicas das duas gerações aceitaram os access tokens vigentes. Uma réplica atrasada recusou o novo token até receber o JWKS. Confirmar propagação antes da assinatura, validar cache HTTP e medir suspensão real permanecem pendentes.

**Estado após o [EXP-008](../../3-step/experiments/EXP-008/README.md)** — Rotação com cache HTTPS e revogação por cliente verificadas localmente. Suspensão integral e prazo residual pendentes.

## Problema e evidência

Uma rotação planejada não deve derrubar tokens vigentes. Uma suspensão precisa limitar o tempo de acesso restante. [REQ-010, 012–013, 015 e 018–019](../../1-step/requirements-matrix.md) distinguem clientes, recurso protegido e sessões.

Em [IMPL-001](../../2-step/implementations/authkestra.md), o gerenciador configurado por réplica validou com uma chave ativa. No [EXP-004](../../3-step/experiments/EXP-004/README.md), publicar ambas no JWKS bastou para verificar as duas assinaturas dos ID tokens. Depois da troca, UserInfo recusou o access token anterior ainda vigente. No [EXP-002](../../3-step/experiments/EXP-002/README.md), reutilizar o código não invalidou o token já emitido.

## Alternativas e proposta

Evitar a troca abrupta em rotações regulares. Pré-publicar a nova chave, habilitar ambas para verificação em todas as réplicas, confirmar propagação e só então mudar a assinatura. Retirar a anterior após o último vencimento aplicável, tolerância e janela de cache definida. Testar separadamente o RP e UserInfo com tokens de ambas as gerações, inclusive rejeição de emissor, destinatário e tipo indevidos. Se faltar suporte público do motor, reabrir [ADR-001](001-motor-oidc.md).

Usar expiração curta como controle adicional. Na retirada de concessão bloquear novas emissões e trocas afetadas. Na suspensão invalidar também a sessão central e medir propagação em cada RP. Comparar verificação de estado pelo recurso e notificação aos produtos pelo prazo exigido. Consentimento retirado não apaga dados já entregues.

## Consequências, reversão e revisão

Exigir evidência de propagação e registro auditável sem tokens. Se a rotação regular falhar, pausar o avanço, manter verificadores das gerações legítimas e retornar à assinatura anterior apenas se a chave ainda for confiável. Comprometimento exige contenção, retirada da chave afetada e nova autenticação quando aplicável. Nunca restaurar concessões retiradas durante um rollback. Reavaliar com alteração de TTL, cache, motor, formato do token ou política de suspensão.

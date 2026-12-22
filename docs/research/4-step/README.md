# Fase 4 · Síntese e decisão arquitetural

[Índice da pesquisa](../README.md) · [Prompt de execução](PROMPT.md)

[Evolução do produto após a pesquisa](roadmap.md) · [Rodadas de revisão](review-rounds.md)

## Ponto de partida

Leia a [matriz de requisitos da fase 1](../1-step/README.md), a [comparação da fase 2](../2-step/README.md) e os [resultados da fase 3](../3-step/README.md). Confira se as três fases avaliaram o mesmo cenário.

## Entrega

Produza `final-recommendation.md`, `decision-matrix.md`, `architecture.md`, `decisions/` e `implementation-plan.md`. Inclua questões abertas e riscos na recomendação. Descreva contratos, dados e domínios na arquitetura.

**Critério de saída** — outro engenheiro consegue rastrear cada recomendação até seus requisitos e experimentos, reproduzir o raciocínio e identificar os limites para iniciar a implementação. Se faltar evidência decisiva, registre a escolha como pendente.

## Registro de execução

| Campo | Registro |
| --- | --- |
| Última ação | Revisão consolidada. |
| Resultados e evidências | [Recomendação](final-recommendation.md) · [Matriz](decision-matrix.md) · [Arquitetura](architecture.md) · [Plano](implementation-plan.md) · [ADRs](decisions/) |
| Revisão independente | Cálculos e código original conferidos. A revisão antecipou o teste de rotação e precisou a garantia de uso único. |
| Pendências | Motor, aprovação do piloto, operação e abertura a terceiros continuam condicionais. |
| Próxima ação | O piloto evoluiu após os experimentos. Consulte o [corte de migração proposto](roadmap.md#4--consolidar-o-runtime-em-rust). |

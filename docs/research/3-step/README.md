# Fase 3 · Validação experimental

[Índice da pesquisa](../README.md) · [Prompt de execução](PROMPT.md)

## Ponto de partida

Reúna os critérios da [fase 1](../1-step/README.md), a matriz de reaproveitamento e as hipóteses da [fase 2](../2-step/README.md). Consulte o inventário preliminar no [índice](../README.md).

## Entrega

Prepare `hypotheses.md`, laboratórios isolados em `experiments/`, `results-matrix.md` e `conclusions.md`. Guarde em cada laboratório suas instruções, dependências fixadas e evidências reproduzíveis.

**Critério de saída** — cada hipótese prioritária tem resultado confirmado, refutado ou inconclusivo. Cada pendência indica se impede a escolha do motor ou a entrada em produção. Um revisor consegue reproduzir a prova que mais influencia a escolha.

## Registro de execução

| Campo | Registro |
| --- | --- |
| Última ação | Revisão consolidada. |
| Resultados e evidências | [Hipóteses](hypotheses.md) · [Resultados](results-matrix.md) · [Conclusões](conclusions.md) |
| Revisão independente | Reproduzidos PostgreSQL, rotação e Config OP. Limites registrados nas conclusões. |
| Pendências | Persistência integrada, MFA e rotação para o piloto. Suspensão e conformidade para operação. |
| Próxima ação | Comparar as alternativas pelos critérios eliminatórios. |

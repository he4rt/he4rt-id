# Matriz de decisão · protocolo de comparação

[Requisitos](../1-step/requirements-matrix.md) · [Implementações](../2-step/reuse-matrix.md) · [Experimentos](../3-step/results-matrix.md)

## Primeiro, verificar elegibilidade

A unidade é a solução integrada para o [mesmo cenário de dois clientes](../1-step/scope.md). Os critérios são cumulativos. A bancada sintética serve para reduzir incerteza. A passagem ao piloto requer o fluxo integrado demonstrado em dados de teste.

| Marco | Exigir evidência do conjunto avaliado |
| --- | --- |
| Piloto integrado | Produto e conta, REQ-001–002, 014 e 018. Protocolo, segurança, consentimento interno e conformidade funcional, REQ-003–013 e 015–017. Licença e origem para o uso previsto, REQ-020. |
| Usuários reais | Piloto mais REQ-019 e 021, incluindo prazo de acesso residual aceito, dependências tratadas e escopo dos testes de conformidade justificado. |
| Terceiros | Operação mais condições externas de REQ-007 e 019, publicação e privacidade aprovadas. |

**Elegível** requer todas as evidências do marco. **Pendente** indica lacuna ou falha com adaptação plausível ainda sem prova. **Descartado** indica incompatibilidade demonstrada na configuração avaliada. Reabrir somente com evidência nova ou outra configuração identificada. Uma vantagem de custo nunca compensa uma eliminação.

## Pesos propostos antes da comparação

Pesos são uma proposta de engenharia baseada em controlar a conta e limitar a manutenção própria. Para cada critério, verificar as duas condições na mesma versão e ambiente. Escala de 0 a 2, um ponto por condição satisfeita. Zero exige duas negativas demonstradas. Vincular cada resposta ao código ou ao teste correspondente.

| Critério | Peso | Primeira condição | Segunda condição | Razão e limite |
| --- | ---: | --- | --- | --- |
| A · Adaptação | 25 | Preserva fluxo original do painel de produtos ao separar o ID | Mantém features de banco do starter | Custo específico de mudar o host |
| I · Integração | 20 | Reutiliza handlers completos de autorização e troca | Reutiliza consumo durável de código | Código de protocolo assumido pela He4rt |
| O · Operação | 15 | Dispensa serviço adicional implantado à parte | Dispensa segundo mecanismo de sessão SSO a conciliar | Componentes a operar continuamente |
| M · Manutenção | 20 | Atualiza via pacote ou imagem publicada sem fork | Atualização de versão já ensaiada com regressão verde | Capacidade de acompanhar correções |
| K · Chaves | 15 | Sobreposição em UserInfo sem verificador próprio | Automação de rotação multi-instância reutilizável | Trabalho próprio após satisfazer continuidade |
| R · Reversão | 5 | Troca de motor ensaiada preservando sujeitos | Retorno à versão anterior ensaiado sem reativar concessões | Custo de saída já reduzido por contratos OIDC |

Para elegíveis com dados completos, calcular `S = (25A + 20I + 15O + 20M + 15K + 5R) / 2`, de 0 a 100. Maior valor favorece menor manutenção própria. Empate mantém escolha pendente. Sem atribuir pontos a dados ausentes, sem redistribuir pesos e sem total parcial. Se ninguém passar, registrar os bloqueios e calcular apenas a sensibilidade da regra. Se só uma passar, justificar as exclusões.

**Cenários fixados.** Na ordem A, I, O, M, K, R, testar preservação do host com (35, 10, 15, 20, 15, 5) e manutenção com (15, 20, 15, 30, 15, 5). Comparar a diferença de pontuação entre duas opções e localizar onde o sinal muda. A prioridade do próximo ensaio depende de qual incerteza pode ser resolvida com os controles disponíveis.

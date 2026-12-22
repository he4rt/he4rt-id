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

## Aplicação do protocolo de afd082d

| Solução | Piloto | Operação e terceiros | Fundamentação |
| --- | --- | --- | --- |
| [001](../2-step/implementations/authkestra.md) 0.16.1 + store SQLx 0.16.1 diretamente no starter atual | **Descartada nesta combinação** | Descartada na mesma configuração | [EXP-005](../3-step/experiments/EXP-005/README.md) falhou na resolução com SQLite. Habilitar postgres de forma aditiva não basta. |
| 001 em derivado somente PostgreSQL | **Pendente** | Pendente | A cópia compilou. [EXP-002](../3-step/experiments/EXP-002/README.md) demonstrou REQ-010 isoladamente. Faltam REQ-002 e 016–017 integrados. [EXP-004](../3-step/experiments/EXP-004/README.md) refutou continuidade em UserInfo. Faltam revogação e perfil de conformidade. |
| [002](../2-step/implementations/composition.md) oxide-auth 0.6.1 + openidconnect 4.1.0 | **Pendente** | Pendente | [EXP-001](../3-step/experiments/EXP-001/README.md) preservou nonce. A concessão é sintética. Faltam REQ-008–010 persistentes, HTTP completo, rotação e evidência de operação. |
| [003](../2-step/implementations/hydra.md) Hydra v2.3.0 | **Pendente** | Pendente | A estratégia permite delegar a interação. Faltam provas locais do fluxo, persistência, sessão, rotação e manutenção da imagem. O serviço separado não sofre o conflito do Cargo. |

**Bloqueios comuns.** Nenhum conjunto integrou a retomada do [HOST](../3-step/experiments/EXP-003/host/README.md) com as duas aplicações. A [origem e a licença](../2-step/repositories.md) dos componentes principais foram identificadas. Conferir dependências efetivamente distribuídas e obrigações de REQ-020 no formato escolhido. Faltam prazo de suspensão validado e conformidade do conjunto para REQ-019 e 021. Nenhuma opção demonstrou as condições para terceiros.

## O que deve ser repetido

- **Armazenamento.** O controle com o host foi cargo check. A prova concorrente usou um banco isolado. O navegador usou memória. Reunir os três na mesma versão da aplicação e repetir EXP-002, 003 e 005. Se mudar o store, retirar a evidência de uso único da avaliação até repetir a prova.
- **Chaves e interação.** REQ-013 no RP passou para as duas assinaturas testadas. O recurso divergiu ao trocar sua chave ativa. Repetir EXP-004 com o validador final, cache, retirada e reautenticação completa, inclusive REQ-015–017. Uma correção só em Discovery não resolve o recurso.
- **Perfil.** [Config OP](../3-step/experiments/EXP-006/README.md) verificou documentos ajustados. [Basic OP](../3-step/experiments/EXP-006/basic.md) tem variantes incompatíveis e ficou sem execução oficial local. Repetir EXP-006 com o emissor real de teste e documentar a variante aplicável.
- **Versões.** A revisão de desenvolvimento de openidconnect difere de 4.1.0. O Hydra de desenvolvimento mudou a origem do Fosite. Fixar novo pacote ou imagem e repetir as provas aplicáveis antes de transferir conclusões entre versões. A resolução de SQLx tentou 0.8.0 no erro e fixou 0.8.6 no laboratório. O reteste deve guardar o lock integrado.

## Sensibilidade da regra

**Zero opções elegíveis.** Não há placar entre motores. A sensibilidade abaixo mede a preferência da regra entre dois custos, sem imputar desempenho às opções pendentes. Para quaisquer duas soluções elegíveis futuras, use Δ = primeira menos segunda em cada critério. Uma mudança de sinal na diferença total inverte a preferência.

| Cenário | Diferença para a base | Se ΔA = 1, ΔI = 0, ΔM = −1 e demais diferenças nulas |
| --- | --- | --- |
| Base | 0 | (25 − 20) / 2 = +2,5 |
| Preservação do host | 5 × (ΔA − ΔI) | (35 − 20) / 2 = +7,5 |
| Manutenção | 5 × (ΔM − ΔA) | (15 − 30) / 2 = −7,5 |

No exemplo, transferir x pontos de peso de A para M produz (5 − 2x) / 2. Há empate em 2,5 pontos transferidos. Acima disso vence a vantagem em manutenção. Alterar pesos hoje mantém todos os bloqueios. A [prioridade de investigação](decisions/001-motor-oidc.md) decorre da disponibilidade dos testes decisivos.

## Revisão independente e efeito na proposta

O revisor refez as somas dos pesos (100 em todos os cenários), as três diferenças e o ponto de empate. Conferiu a revisão 1d5d1c7 dos pacotes 0.16.1. O [consume_code](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-store-sqlx/src/lib.rs#L1076-L1104) altera condicionalmente a linha. A [troca](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/token.rs#L1149-L1189) ainda pode falhar após consumo. Corrigimos o ADR-001 para afirmar **no máximo uma troca bem-sucedida**, sem prometer entrega.

**Objeção decisiva.** Remover SQLite só resolve o Cargo. [UserInfo](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-op/src/handlers/userinfo.rs#L69-L78) chama o gerenciador sem audiência esperada. [validate_token](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/token/mod.rs#L842-L861) nesse caminho desativa a comparação de audiência e usa uma chave de validação. O [gerenciador](https://github.com/Authkestra/authkestra/blob/1d5d1c71a720de8001884666f5522ef39d035945/crates/authkestra-engine/src/token/mod.rs#L312-L323) reúne material de emissão e validação. A tolerância padrão é 60 s, diferente do zero explícito no controle de expiração.

A revisão mudou a ordem da primeira entrega. Exigir uma prova pequena de sobreposição e política de destinatário sem distribuir chaves privadas ao recurso antes de construir a experiência da Academy. Se falhar, antecipar o ensaio com Hydra.

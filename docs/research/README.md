# He4rt ID · pesquisa de arquitetura

**Qual é a menor solução que permite à He4rt operar um provedor OpenID Connect confiável e manter o controle das contas?**

**Piloto atualizado em 22/12/2026.** O ID agora executa o gateway em Rust, o consentimento no Laravel e as tentativas e retiradas em PostgreSQL. Os experimentos preservam o contexto das versões estudadas. O [guia do He4rt ID](../../apps/id/README.md) reúne os comandos e as quatro URLs. O [EXP-008](3-step/experiments/EXP-008/README.md) registra cadastro com TOTP, SSO entre Academy e Conf, rotação de chaves e o ciclo de um cliente externo simulado. Use somente contas sintéticas.

[Recomendação e pendências](4-step/final-recommendation.md) · [Arquitetura e diagramas](4-step/architecture.md) · [Plano de implementação](4-step/implementation-plan.md) · [Matriz de decisão](4-step/decision-matrix.md)

| Decisão | Estado |
| --- | --- |
| [ADR-001 · Motor OIDC](4-step/decisions/001-motor-oidc.md) | Authkestra 0.16.3 no piloto atual e 0.16.1 na pesquisa original. Escolha de produção pendente. |
| [ADR-002 · Conta e produtos](4-step/decisions/002-conta-e-produtos.md) | Identity Only com retomada por tentativa. Domínios públicos propostos. |
| [ADR-003 · Chaves e revogação](4-step/decisions/003-chaves-e-revogacao.md) | Sobreposição com cache HTTPS e retirada por cliente testadas. Suspensão verificada no piloto. Prazo em operação real ainda em aberto. |

## Onde retomar

**Plano atual** — [Fases 4 a 8 do produto](4-step/roadmap.md) e [duas revisões do piloto](4-step/review-rounds.md). O próximo passo sugerido é integrar um consumidor Laravel para Rust com sessões e banco próprios. A [revisão do emissor](../../apps/issuer/DEPENDENCIES.md) continua necessária antes da operação externa.

Para revisar a pesquisa, siga os [21 requisitos](1-step/requirements-matrix.md), a [comparação de código](2-step/reuse-matrix.md) e os [seis experimentos originais](3-step/results-matrix.md). Os prompts originais permitem repetir uma fase quando a versão de um componente ou uma premissa mudar.

| Fase | Pergunta | Estado | Prompt |
| --- | --- | --- | --- |
| [1 · Requisitos](1-step/README.md) | O que o provedor precisa garantir? | Concluída | [Executar](1-step/PROMPT.md) |
| [2 · Implementações](2-step/README.md) | Que componentes já atendem aos requisitos? | Concluída | [Executar](2-step/PROMPT.md) |
| [3 · Experimentos](3-step/README.md) | O que conseguimos reproduzir no Sycorax? | Concluída | [Executar](3-step/PROMPT.md) |
| [4 · Decisão](4-step/README.md) | Que arquitetura conseguimos justificar e manter? | Concluída | [Executar](4-step/PROMPT.md) |

Use a tabela como fonte do estado de cada fase. Marque **Em andamento**, **Bloqueada** ou **Concluída** conforme o critério de saída. Ao mudar o estado, atualize a próxima ação acima e o registro da respectiva pasta. Uma fase pode terminar com uma conclusão negativa.

## Decisões e hipóteses

- **Decisão de produto — Identity Only.** O He4rt ID autentica a pessoa e controla o compartilhamento de atributos com clientes internos e externos. Cada produto administra sessões locais, equipes, roles, permissões e policies.
- **Exemplo de aceitação.** Uma pessoa entra na Academy e depois na Conf com a mesma identidade. Ser instrutora na Academy não lhe concede permissão para publicar palestras na Conf.
- **Proposta de experiência.** Cadastro e conta em `id.he4rt.dev`, registro de aplicações em `developers.he4rt.dev`. O cadastro global deve funcionar sem criar uma equipe. Os domínios e o desenho de publicação ainda precisam de validação.
- **Hipótese técnica.** Reaproveitar as contas, passkeys e MFA do Sycorax. Preferir componentes Rust mantidos, com licenças compatíveis com o objetivo de distribuição MIT. Comparar com um serviço separado sob os mesmos critérios.
- **Questões em aberto.** Qual o prazo máximo de acesso após suspensão? Como operar a custódia das chaves e a recuperação de conta? Podemos usar o mesmo identificador para clientes de setores diferentes?

## Inventário preliminar

A primeira exploração usou o starter em `8c6790c`. O laboratório relatou três testes locais entre dois caminhos. O primeiro combinou `oxide-auth` e `openidconnect`. O segundo exercitou os handlers de `authkestra-op` em memória. Houve alertas do Cargo para `rsa` e `chrono`. As lacunas iniciais de HTTP, PostgreSQL e suíte oficial foram investigadas na [fase 3](3-step/conclusions.md).

Se disponíveis na máquina de pesquisa, consulte estes materiais antes de repetir trabalho.

| Material local opcional | Uso |
| --- | --- |
| `~/.local/share/claude/sync-artifacts/20261221-172357-he4rt-id-identity-only.html` | Visão do produto e fluxos propostos |
| `~/Downloads/he4rt-id-pesquisa-IaO4ly/README.md` | Levantamento preliminar, referências e limitações |
| `~/Downloads/he4rt-id-pesquisa-IaO4ly/he4rt-id-laboratorio.zip` | Fontes dos testes, manifestos, lockfiles e relatórios |

Esses materiais estão fora do Git. Se faltarem, registre a lacuna e reconstrua as provas a partir das fontes primárias. Mantenha no repositório tudo que for necessário para reproduzir as conclusões finais.

## Regras para executar cada prompt

1. Confira a branch e o estado do Git. Mantenha as quatro fases em `research/he4rt-id`. Leia [AGENTS.md](../../AGENTS.md), o [índice de regras](../../.ai/rules/index.md) e as regras aplicáveis antes de editar. Consulte as skills do projeto e a documentação da versão instalada ao trabalhar com o framework.
2. Leia o README da fase e o registro anterior. Trabalhe em português, dentro de `docs/research/`. Preserve os prompts como instruções de execução e escreva os resultados em arquivos separados. Não altere a aplicação, publique serviços ou incorpore código upstream ao produto.
3. Divida investigações independentes entre subagentes especializados. Delimite o escopo e os arquivos de cada um. Instrua cada subagente a ler primeiro `.ai/rules/index.md` e inclua “You are a subagent. Don't run memo.” Consolide divergências pelas fontes originais.
4. Registre normas, fatos observados, resultados experimentais, inferências, hipóteses, recomendações e decisões como categorias distintas. Para normas, cite seção e versão. Para código, use repositório, SHA, arquivo e símbolo. Para experimentos, guarde comandos, ambiente, saída relevante e limitações.
5. Mantenha a cadeia de evidências com identificadores estáveis e links relativos. Por exemplo, `REQ-001 → IMPL-002 → EXP-003 → ADR-001`. Preserve as referências anteriores ao revisar um resultado. Identifique explicitamente itens sem cobertura.
6. Peça a um revisor independente que tente refutar a principal conclusão com as fontes registradas. Documente divergências, evidência decisiva e questões que permanecem abertas. Não invente resultados quando uma ferramenta ou um ambiente estiver indisponível.
7. Atualize o registro da fase com links para os resultados, estado da revisão, pendências e próxima ação. Verifique links locais e `git diff --check`. Faça commits convencionais pequenos por assunto, incluindo apenas os arquivos da pesquisa. Apresente um resumo com evidências, limitações e commits.

Ao executar as quatro fases em sequência, avance quando o critério da fase anterior estiver atendido. Se faltar uma decisão exclusiva do responsável pelo produto, explique o impacto e prossiga nas tarefas independentes.

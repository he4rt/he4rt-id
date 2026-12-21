# He4rt ID · pesquisa de arquitetura

**Qual é a menor solução que permite à He4rt operar um provedor OpenID Connect confiável e manter o controle das contas?**

A pesquisa compara um provedor embarcado em Rust, uma composição de bibliotecas e um serviço separado. A decisão sobre o motor está aberta.

## Onde retomar

**Próxima ação** — executar a fase 1 na branch `research/he4rt-id`. A pesquisa preliminar ainda precisa de validação pelas quatro fases.

Para retomar em uma conversa nova, envie a instrução abaixo na raiz do repositório.

> Leia docs/research/README.md e execute o PROMPT.md da primeira fase pendente. Se já houver trabalho nessa fase, retome do último registro. Pare ao concluir a fase e informe qual evidência permite avançar.

| Fase | Pergunta | Estado | Prompt |
| --- | --- | --- | --- |
| [1 · Requisitos](1-step/README.md) | O que o provedor precisa garantir? | Pendente | [Executar](1-step/PROMPT.md) |
| [2 · Implementações](2-step/README.md) | Que componentes já atendem aos requisitos? | Pendente | [Executar](2-step/PROMPT.md) |
| [3 · Experimentos](3-step/README.md) | O que conseguimos reproduzir no Sycorax? | Pendente | [Executar](3-step/PROMPT.md) |
| [4 · Decisão](4-step/README.md) | Que arquitetura conseguimos justificar e manter? | Pendente | [Executar](4-step/PROMPT.md) |

Use a tabela como fonte do estado de cada fase. Marque **Em andamento**, **Bloqueada** ou **Concluída** conforme o critério de saída. Ao mudar o estado, atualize a próxima ação acima e o registro da respectiva pasta. Uma fase pode terminar com uma conclusão negativa.

## Decisões e hipóteses

- **Decisão de produto — Identity Only.** O He4rt ID autentica a pessoa e controla o compartilhamento de atributos com clientes internos e externos. Cada produto administra sessões locais, equipes, roles, permissões e policies.
- **Exemplo de aceitação.** Uma pessoa entra na Academy e depois na Conf com a mesma identidade. Ser instrutora na Academy não lhe concede permissão para publicar palestras na Conf.
- **Proposta de experiência.** Cadastro e conta em `id.he4rt.dev`, registro de aplicações em `developers.he4rt.dev`. O cadastro global deve funcionar sem criar uma equipe. Os domínios e o desenho de publicação ainda precisam de validação.
- **Hipótese técnica.** Reaproveitar as contas, passkeys e MFA do Sycorax. Preferir componentes Rust mantidos, com licenças compatíveis com o objetivo de distribuição MIT. Comparar com um serviço separado sob os mesmos critérios.
- **Questões em aberto.** Qual motor permite controlar consentimento e persistência? Como preservar a sessão durante o segundo fator? Qual o prazo de acesso residual após suspensão? Que manutenção a He4rt assume?

## Inventário preliminar

A primeira exploração usou o starter em `8c6790c`. O laboratório relatou três testes locais entre dois caminhos. O primeiro combinou `oxide-auth` e `openidconnect`. O segundo exercitou os handlers de `authkestra-op` em memória. Houve alertas do Cargo para `rsa` e `chrono`. Faltam validação HTTP com clientes independentes, PostgreSQL e suíte oficial para provedores.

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

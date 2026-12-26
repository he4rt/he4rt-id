# Acessibilidade e navegação por teclado

A correção com melhor evidência é fazer a rolagem respeitar os cabeçalhos fixos. Em dois percursos de teclado, uma alteração temporária no Chromium reduziu de **9 para 0** as paradas com foco inteiramente encoberto. O código do produto permaneceu intacto.

## Cobertura e limites

A [matriz de navegação](evidence/browser.ndjson) reúne 87 combinações de tela, perfil, estado ou tema em 390×844, 768×1024, 1024×768 e 1440×900. As 348 observações no Chromium 161 tiveram um único `h1` e nenhuma excedeu a largura do documento. Isso ainda permite textos truncados, rolagem em contêineres internos e controles escondidos. O ID usa tema escuro, o starter usa claro e os 17 artigos foram exercitados nas duas paletas.

O axe-core 4.14.1 foi executado sobre as páginas carregadas, com as etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` e `wcag22aa`. Houve 195 sinalizações de elementos em 140 observações, com repetição de componentes por rota e largura. A [amostra de rótulos, cores e nomes](evidence/a11y-names.json) cruza os resultados com o DOM e a árvore de acessibilidade exposta ao Playwright. Os perfis `fresh` e `op2` reproduzem a conta com 88 autorizações e o membro de equipe do starter.

| Família de sinalizações | Ocorrências | Triagem |
| --- | ---: | --- |
| Links em texto | 21 | 20 em Auditoria, 1 em Acessos. Um único padrão de implementação, A11Y-02. |
| Buscar na documentação | 68 | O texto do botão está no nome. O atalho adicional Ctrl K já tem `aria-keyshortcuts`. |
| Cartões com totais do admin | 48 | “Contas 500” e “Abrir Contas (500)” preservam a sequência. A [orientação do W3C sobre nome e rótulo](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html) permite ignorar a pontuação. |
| Menu da conta | 42 | A inicial do avatar aparece ao lado do nome completo. O nome acessível inclui a identificação da pessoa. |
| Seletor de equipe do starter | 16 | O nome da equipe está presente. O identificador textual secundário, como `nucleo-01`, fica fora do nome. Validar ditado com equipes homônimas e expor o identificador se for necessário para distingui-las. |

As quatro últimas linhas correspondem a 174 alertas de `label-content-name-mismatch`. A triagem por componente não confirmou 174 defeitos. Permanecem verificações manuais marcadas como `incomplete` em contraste (172 observações), atributos ARIA (72), nomes (14) e links (7), com sobreposição. Não há declaração de conformidade integral. Frequências abaixo estimam exposição durante as tarefas. Não foram coletadas métricas de uso real.

## A11Y-01 · O cabeçalho esconde o foco ao voltar

**P1 · esforço pequeno · operador e desenvolvedor · navegação reversa após rolagem · confiança alta.**

Abra Contas com a primeira página cheia ou [Cadastrar uma aplicação](../../crates/panels/panel-docs/resources/markdown/apps/registro.mdx). Partindo do topo e sem clicar, pressione Tab até sair do último controle. Volte com Shift+Tab. No [admin móvel](evidence/a11y-admin-390.png), a 29ª volta põe o foco no campo de busca entre 2 e 42 px, sob uma barra opaca de 69 px. No [guia móvel](evidence/a11y-docs-390.png), a 9ª volta alcança “Copiar código” entre 6 e 50 px, sob uma barra de 65 px. A pessoa pode pressionar Enter sem ver o alvo.

| Percurso reverso | 390 | 768 | 1024 | 1440 |
| --- | ---: | ---: | ---: | ---: |
| Contas, paradas encobertas / paradas totais | 1/34 | 4/34 | 0/42 | 0/42 |
| Guia de cadastro, mesmo critério | 2/19 | 0/20 | 2/40 | 0/46 |

**Experimento.** Com redução de movimento, a cada retorno verificamos o retângulo de `document.activeElement`, `:focus-visible` e o elemento no centro do controle. Contamos apenas alvos fora do cabeçalho, inteiramente dentro da sua área e com o próprio cabeçalho ou um filho sobre o centro. A barra do guia tem fundo a 95% e desfoque. A medida descreve sobreposição geométrica. [Dados de partida](evidence/a11y-focus.json).

O [menu administrativo](../../resources/js/components/navigation/panel-sidebar.tsx#L166) e o [cabeçalho de docs](../../crates/panels/panel-docs/resources/js/features/documentation/articles/components/header.tsx#L55) ficam fixos durante a rolagem. Repetimos no navegador, aplicando ao elemento raiz `scroll-padding-top` igual à altura da barra visível mais 8 px, só onde ela existe. Resultado de [nova medição](evidence/a11y-focus-trial.json) de 0/277, preservando o número de paradas. A [técnica C43](https://www.w3.org/WAI/WCAG22/Techniques/css/C43) trata a [obstrução do foco](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

**Proposta e aceite.** Dar à barra e à reserva de espaço a mesma medida por breakpoint no layout de cada painel. Remover a fixação também resolveria a sobreposição, com perda de acesso rápido à navegação. Repetir ida e volta nas oito combinações, exigir todos os indicadores visíveis e testar âncoras, zoom e troca de orientação para evitar recuo duplo.

## A11Y-02 · Links de conta dependem da cor no histórico

**P2 · esforço pequeno · operador · cada consulta ao log · confiança alta.**

No celular, abra [Auditoria](evidence/a11y-audit.png) ou Acessos e tente reconhecer o link de operador ou conta sem passar o ponteiro. Em [log.tsx](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/log.tsx#L38) o sublinhado depende de hover. O destaque roxo e o texto cinza adjacente apresentam razão de **1,13:1**. Essa comparação é entre textos. O [critério de uso da cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) pede outra pista visual quando a diferença de luminosidade é insuficiente. O estilo se repete no desktop, embora o axe só tenha marcado a composição de 390 px.

**Proposta e aceite.** Sublinhar o link em repouso, manter o indicador de foco e restringir o estilo à navegação dentro de frases. Um ícone adicional consumiria espaço em cada linha. Em ambas as listas, identificar o link em escala de cinza antes do hover e navegar à conta correta por toque e Enter. Reexecutar a regra `link-in-text-block` nas quatro larguras.

## A11Y-03 · Ações iguais perdem o alvo quando lidas isoladamente

**P2 · esforço pequeno · membro e operador · toda lista com mais de um registro · confiança alta no nome exposto, média no impacto.**

Examine os botões e links por função na [árvore acessível](evidence/a11y-names.json). Em [Minha conta](../../crates/panels/panel-app/resources/js/features/account/connections/components/revoke-access.tsx), 88 botões anunciam “Retirar acesso”. Em [Contas](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/accounts.tsx), 12 links anunciam “Ver acessos”. Na [fila](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/applications.tsx), oito botões anunciam “Aprovar”. A pessoa precisa recuperar o contexto da linha ou abrir a confirmação para reconhecer o destino. A lista semântica preserva contexto na leitura sequencial, uma distinção prevista na [orientação sobre propósito dos links](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html).

**Proposta e aceite.** Preservar o texto visível no início e acrescentar um sufixo acessível com nome e identificador suficiente para distinguir homônimos, inclusive ambiente quando aplicável. Exemplo “Aprovar Clube de leitura, produção, cadastro 160”. Usar texto visualmente oculto ou `aria-labelledby` com o rótulo seguido do identificador. O atributo `title` sozinho exige descobrir a dica. Conferir dois itens homônimos e a listagem de botões por leitor de tela antes de abrir o diálogo. A confirmação deve identificar o mesmo registro e começar em Cancelar quando destrutiva.

## A11Y-04 · O teclado percorre a árvore inteira até o artigo

**P2 · esforço pequeno · leitor de documentação · abertura direta de cada guia no desktop · confiança alta.**

Abra `/docs/apps/registro` e use apenas Tab. A [primeira ação em main](evidence/a11y-keyboard.json) é “Copiar Markdown” na 26ª parada em 1440 px. Em 390 px, “Nesta página” aparece na quinta. A [árvore de artigos](../../crates/panels/panel-docs/resources/js/features/documentation/articles/pages/show.tsx) antecede o conteúdo e seus 17 links e quatro botões de grupo entram na ordem de tabulação. O leitor que veio da configuração de um app repete esse caminho para copiar exemplos. O landmark `main` ajuda quem pode saltar entre regiões.

**Proposta e aceite.** Adicionar “Pular para o artigo” no primeiro foco com destino no título ou início de `main`, aproveitando a [orientação sobre blocos repetidos](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html). Recolher a árvore por padrão prejudicaria a descoberta de artigos vizinhos. Exigir Tab, Enter e mais um Tab para chegar à primeira ação do conteúdo, com foco visível e ordem preservada em links diretos com fragmento.

## Controles que devem permanecer e validação humana

O [registro de teclado](evidence/a11y-keyboard.json) confirma em 390 e 1440 px que “Suspender” e “Retirar acesso” abrem com foco em Cancelar. Escape devolve o foco ao botão original. A gaveta administrativa também devolveu o foco ao gatilho após o fechamento por toque em 390 px. A busca do guia recebeu o foco por Ctrl+K, seta para baixo selecionou o resultado MCP e Escape retornou ao ponto anterior. A busca de contas anuncia a quantidade e a faixa por duas regiões. Ao enviar o filtro o foco cai em `body` e o próximo Tab retorna à busca. Conferir verbalmente se há repetição antes de mudar os anúncios.

Para fechar a avaliação, pedir a participantes com NVDA + Firefox e VoiceOver + Safari que localizem uma autorização entre homônimos, cancelem a operação, consultem o guia pelo teclado e retornem. Registrar destino, anúncio ouvido, tentativas e perda de foco. Repetir com comando por voz, zoom a 200% e largura equivalente a 320 px. As medições em Chromium e a inspeção da árvore não substituem essas sessões.

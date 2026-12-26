# Quanto custa concluir a tarefa

**O maior custo observado foi recuperar contexto.** Em particular, uma troca de página pode tirar da janela as primeiras pendências. Um retorno à lista pode perder a seleção. E uma pessoa que tenta cancelar uma ação protegida pode voltar à própria confirmação.

Adotamos uma ativação por clique, toque ou comando equivalente. Preencher um campo conta à parte. Abrir um menu e escolher o item conta duas vezes. Tab mede deslocamento de foco e não entra na soma de ativações. A meta é uma proposta a testar. Quando a tarefa não terminou, não há economia quantificável. Os relatos de [admin](admin-experience.md), [membro](user-experience.md) e [integração](developer-experience.md) detalham condições, decisões, feedback e recuperação.

| Tarefa e ponto de partida | Linha de base em Chromium | Custo que a proposta deve eliminar ou preservar |
|---|---|---|
| Achar conta por e-mail, já em Contas | 1 campo + Buscar. “Ver acessos” acrescenta 1 troca de seção. | Preservar custo e explicitar que o link leva ao histórico. |
| Achar publicações a partir da conta 2 | Trocar de seção e buscar pelo e-mail trouxe zero. O número 2 trouxe 34 coincidências. A consulta manual com o UUID correto trouxe 20. | 1 ativação para o conjunto exato, sem copiar identificadores. |
| Saber quem publicou o app 160 | Copiar UUID, mudar para Contas, colar e buscar não resolveu a conta. | 1 ativação em “Publicador”. Voltar deve retomar a linha e a página. |
| Revisar uma pendência visível, partindo de Contas | Em análise → Aprovar → confirmação. Duas ativações até o diálogo. A terceira efetiva a decisão. | Preservar confirmação e resolver conta e domínio antes de decidir. Aprovação real exercitada em base isolada pela suíte do ID. |
| Entender por que um app aguarda revisão | Estado e dados do cadastro estão disponíveis. A lista de eventos de acesso não é um histórico de análise. | Mostrar o que está pendente e quem age em seguida. Não sugerir causa individual, prazo ou justificativa ausente no modelo. |
| Consultar auditoria a partir de Contas | Aplicações → Ver auditoria, se a linha já aparece. Buscar “Aplicação aprovada” na auditoria deu zero. A chave interna encontrou 1.000. | Manter 2 ativações pelo app. Oferecer a operação pelo rótulo sem exigir conhecer a chave. |
| Cadastrar app local desde Minha conta | 3 ativações + 2 campos. Retorno raiz sem barra exige correção e reenvio. | Manter 3 ativações. Exemplo válido no campo e ajuda em 1 ação opcional. Colisão explícita deve exigir só uma correção. |
| Diagnosticar callback a partir do detalhe | Comparador em 1 abertura + 1 campo. Desvio observado para o artigo via Início, guia MCP, cadastro e seção, 4 ativações e saída da tela. | 1 ação até a seção correta. Preservar o comparador e o rascunho. |
| Consultar um segundo app do mesmo recorte | Filtro, busca, abrir e “Minhas aplicações” mostram novamente 20 em vez de 1. | Retomar o resultado sem repetir filtro e digitação. |
| Identificar e retirar autorização | Busca por nome ou domínio quando há mais de uma. Retirar → confirmar, 2 ativações. | Preservar 2 e confirmar o nome correto, com retorno de foco e estado vazio útil. |
| Configurar MCP desde Minha conta | Ver guia, configurar cliente externo e escolher permissões no navegador. Conectar agente conclui, com edição e retirada opcionais. | Guia em 1 ativação sem percorrer todas as linhas. A escolha de permissões continua no navegador. |
| Conferir e encerrar um agente | A linha informa permissões concedidas. Desconectar agente → Desconectar, depois HTTP 401 no cliente. | Preservar 2 ativações e indicar qual agente foi afetado também na saída coletiva. |
| Abandonar confirmação de senha | Segurança → Gerenciar tokens → Voltar para Segurança → Início. A confirmação reaparece, mesmo ao abrir /app outra vez. | Até 2 ativações do diálogo de confirmação até a home, sem digitar senha, sem liberar o recurso. |

## Medições de escala

[Valores brutos](evidence/costs.json). Medianas de cinco carregamentos de documento por cenário em janela de 1440×900 com cache aquecido, servidor Rust local em debug e frontend compilado. FCP indica quando algo foi desenhado. Não mede conclusão da tarefa. A altura e o percurso do foco são mais relevantes do que a latência absoluta nesta amostra.

| Cenário | Dados Inertia, bytes | Elementos no DOM | FCP mediano, ms |
|---|---:|---:|---:|
| Minha conta, vazia | 855 | 154 | 48 |
| Minha conta, 88 autorizações | 28.356 | 1.490 | 120 |
| Lista de 20 apps | 7.559 | 442 | 52 |
| Detalhe do app 1 | 3.485 | 381 | 56 |
| Admin, 500 contas com 12 por página | 2.192 | 500 | 60 |
| Admin, 20 pendências com 8 por página | 3.469 | 463 | 60 |
| Admin, 1.000 operações com 20 por página | 4.018 | 353 | 52 |
| Guia de cadastro | 8.437 | 287 | 56 |

Com foco inicial no documento, chegar ao link do MCP levou **7 Tab na conta vazia e 113 na conta com 88 autorizações**. No celular o título do cartão passou de y=760 para y=15.479. O volume também empurra Atividade para y=15.703. A diferença inclui conteúdo, links de projetos publicados e histórico. Não isolamos o custo marginal de cada linha.

**Experimento recomendado.** Posicionar o acesso a Agentes antes da lista e limitar a primeira porção de conexões, mantendo a busca sobre o conjunto inteiro. Repetir com 0, 1, 12 e 88 autorizações e com o alvo no último lote. Verificar quantidade de Tab, resultado exato, restauração do foco e bytes. Comparar, em um segundo passo, renderização parcial e paginação no servidor. O primeiro ajuste de navegação independe de trocar a consulta.

## Três ensaios no navegador

Alterações temporárias, sem persistência no produto. São provas de comportamento técnico. Ainda falta medir descoberta e compreensão com pessoas.

| Hipótese | Intervenção e controle | O que mudou |
|---|---|---|
| O percurso até o guia depende da ordem dos blocos | Clonar o link existente do MCP no fim do resumo da conta. Pressionar Tab desde o documento com 0 e 88 conexões. | O primeiro link ficou visível e chegou na 7ª parada nas quatro larguras, nos dois perfis. Antes, 113 paradas com volume no desktop. O cartão original continuou no fim. |
| Ajuda contextual pode manter o formulário | Com nome, projeto e retorno preenchidos, inserir ao lado do retorno link nativo para a seção, com nova aba, `noopener noreferrer`. Usar uma URL de origem com marcador de draft inválido para detectar propagação. | Em 4/4 larguras, uma ação abriu o título abaixo do cabeçalho. A nova aba não recebeu parâmetros, referência à origem ou acesso à janela inicial. Os três campos permaneceram intactos. |
| O cabeçalho encobre o foco na rolagem reversa | Repetir o percurso com margem de rolagem superior igual à altura do cabeçalho mais 8 px, aplicada em memória. | De 9 paradas inteiramente cobertas em 277 para 0 nas mesmas 277. Revalidar com o cabeçalho redimensionado e após navegação interna. |

[Dados de navegação](evidence/navigation-trial.json) · [Teclado antes](evidence/a11y-focus.json) · [Teclado com ajuste](evidence/a11y-focus-trial.json)

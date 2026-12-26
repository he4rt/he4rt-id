# Design system e leitura das telas

O principal ganho visual está em mostrar **qual registro está em análise e o que o diferencia**. Em 390 px, a fila exibe quatro totais antes do endereço a conferir. Em Developers, o domínio desaparece e dois projetos podem parecer iguais. A revisão deve preservar o espaço de toque e redistribuir a informação.

## Como verificamos

Em `931bd17`, comparei [DESIGN.md](../../DESIGN.md), [catálogo](../../docs/components.md), componentes React e estilos calculados no Chromium com toque. A [matriz](evidence/design-matriz.json) cobre 8 vistas em 390×844, 768×1024, 1024×768 e 1440×900. Inclui o catálogo estático do Storybook, ID, Docs, Admin e uma lista do starter para controle. Conferi o tema aplicado a cada vista. O resultado de 110 testes em 33 arquivos do Storybook e os quatro testes de design foram positivos. A comparação visual agrega cenários ausentes do catálogo.

Em listas, contei itens inteiros dentro da janela inicial e medi o retângulo do primeiro item em CSS px. Para detectar corte, comparei `scrollWidth` e `clientWidth` de títulos e parágrafos. A contagem depende do conteúdo e da fonte. Para cada risco, a exposição é uma hipótese por tarefa. Não há dados de frequência real.

## DS-01 · O mesmo estado muda de nome entre painéis

**P2 · esforço pequeno · publicadores e suporte · exposição em toda comparação de pendências e recusas · confiança alta.**

Abra Developers e compare os projetos 008 e 004 com os mesmos registros em Aplicações no Admin. A [amostra de estados](evidence/design-estados.json) mostra divergências em dois dos quatro estados persistidos.

| Valor | Developers | Administração | Rótulo sugerido |
|---|---|---|---|
| `active` | Ativa | Ativa | Ativa |
| `pending` | Em revisão | Em análise | Em análise |
| `rejected` | Rejeitada | Recusada | Recusada |
| `disabled` | Desativada | Desativada | Desativada |

O [componente do app](../../crates/panels/panel-app/resources/js/features/developers/applications/components/application-status.tsx) combina texto e ícone via [StatusBadge](../../resources/js/components/data-display/status-badge.tsx). O [Admin](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/applications.tsx) escolhe a cor de um Chip local e recebe o [texto do servidor](../../crates/panels/panel-admin/src/features/identity/operations/data.rs). A documentação usa “Em revisão” em [cadastro](../../crates/panels/panel-docs/resources/markdown/apps/registro.mdx) e [credenciais](../../crates/panels/panel-docs/resources/markdown/apps/credenciais.mdx). Durante o suporte, isso sugere etapas diferentes para a mesma situação.

**Mudança e aceite.** Usar o vocabulário da fila e do verbo Recusar, atualizar guias, filtros e detalhe em conjunto. Alinhar os dois usos de StatusBadge. O domínio fornece o mesmo rótulo em português aos painéis e mantém o valor de protocolo. Os painéis escolhem ações locais. Alternativa de menor esforço, conservar os mapas separados com teste de paridade. Para cada estado, verificar o mesmo rótulo, significado e indicador nos dois painéis. Separar visualmente ambiente, estado e publicação. Um cadastro em teste pode estar ativo sem ter passado pela fila.

## DS-02 · A fila prioriza totais sobre o endereço a validar

**P2 · esforço médio · administração · exposição em toda consulta à fila · confiança alta na geometria e média no efeito sobre a decisão.**

Abra “Em análise” desde o topo, com 20 pendências. A [captura de 390 px](evidence/design-densidade.png) mostra o nome e parte dos identificadores. O domínio a conferir e as ações ficam abaixo da dobra. Esta medição antecede a paginação descrita em ADM-02.

| Tela | Início do primeiro item | Altura do item | Pendências inteiras | Contas inteiras na lista de Contas |
|---|---:|---:|---:|---:|
| 390 × 844 | 661 | 397 | 0 | 1 |
| 768 × 1024 | 485 | 273 | 1 | 8 |
| 1024 × 768 | 488 | 273 | 1 | 4 |
| 1440 × 900 | 493 | 273 | 1 | 6 |

O [cabeçalho de operações](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/operations-header.tsx) repete os quatro totais na fila. O [diretório](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/directory.tsx) usa 20 px de padding a partir de 640 px, apesar de a densidade compacta indicar 16 px. [Cada item](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/applications.tsx) repete o estado do filtro e dedica um bloco inteiro aos dois identificadores antes do retorno.

**Mudança e aceite.** Na fila filtrada, conservar a contagem relevante, busca e filtros. Mostrar na primeira leitura aplicação, ambiente, publicador reconhecível e domínio. Disponibilizar IDs completos e URL exata pela expansão da linha e na confirmação. Se os demais totais forem indispensáveis, oferecer um resumo recolhível. Só trocar 20 por 16 px teria efeito pequeno. Meta para a mesma massa, com alvos de 44 px, é exibir o domínio da primeira pendência em 390 px sem rolar e três registros comparáveis em 1440 px. Confirmar sempre apresenta o retorno completo, inclusive caminho, antes da decisão.

## DS-03 · Linhas de projetos diferentes podem parecer idênticas no celular

**P2 · esforço pequeno · desenvolvedor com vários projetos · exposição ocasional, maior em famílias de apps · confiança alta na reprodução e média na prevalência.**

Em [Minhas aplicações](evidence/design-nomes.png), com 20 registros, 8 subtítulos e 1 nome ficaram cortados em 390 px. Em 768 e 1024 px houve um corte em cada categoria. Em 1440 px nenhum. O [componente da linha](../../crates/panels/panel-app/resources/js/features/developers/applications/components/application-list.tsx) oculta o domínio abaixo de 768 px e trunca nome e projeto simultaneamente. O atributo title tem utilidade limitada no toque.

No [ensaio de homônimos](evidence/design-par.png), adaptei apenas a resposta Inertia no navegador para apresentar duas aplicações “Clube de Leitura”, ambas ativas em produção. Os projetos “Clube de Leitura da Comunidade Sul” e “Clube de Leitura da Comunidade Norte” exigem 315 e 332 px em um espaço de 218 px. Os dois terminam visualmente em “Clube de Leitura da…”. [Dados do ensaio](evidence/design-estados.json). A pessoa precisa entrar no detalhe ou já conhecer o termo a pesquisar para decidir qual abrir.

**Mudança e aceite.** Em celular, mover o estado para a segunda linha quando faltar espaço, mostrar o domínio e permitir quebra do projeto. Se os domínios coincidirem, expor o identificador diferenciador no próprio item. Uma expansão local é alternativa para dados extensos. O ensaio deve permitir distinguir Sul e Norte sem mouse e sem abrir detalhes. Repetir com mesmo domínio e callbacks distintos. Manter situação e ambiente legíveis a 390 px e a ordem de leitura a 768 px.

## DS-04 · O catálogo escuro omite as variantes do produto

**P3 · esforço pequeno · manutenção de interface · exposição em toda revisão de tema pelo catálogo · confiança alta.**

Abra [Identidade visual](evidence/design-catalogo.png) em escuro e compacto. Em [preview.tsx](../../.storybook/preview.tsx), os controles alteram tema e densidade. O atributo `data-panel` fica ausente. A [paleta específica](../../resources/css/app.css) e o [fundo da documentação](../../resources/css/heroui.css) dependem dele. Comparei as variáveis calculadas na raiz.

| Superfície | Destaque | Fundo |
|---|---|---|
| Catálogo escuro | `#93b4ff` | `#101012` |
| Login, Developers e Admin do ID | `#b699ff` | `#101012` |
| Artigos escuros | `#b699ff` | `#111110` |
| Equipes do starter em claro | `#1d4ed8` | `#f5f5f5` |

**Mudança e aceite.** Incluir no catálogo contextos nomeados para ID, Admin ID, Docs e starter com seus padrões de densidade e cor. Uma alternativa é manter cenários fixos por produto em [Identidade visual](../../resources/stories/foundations/identity.stories.tsx). Verificar na raiz e em um diálogo a combinação efetiva de fundo, destaque e densidade. Preservar o starter azul. Manter a leitura dos artigos em Outfit e os componentes operacionais em Inter.

## Alterações propostas para DESIGN.md

| Seção | Regra a registrar | Verificação no catálogo |
|---|---|---|
| Overview e Colors | Identificar os contextos de produto, tema e densidade. Reservar cores de estado para informação com significado. | DS-04, comparar a mesma ação no painel e no diálogo. |
| Voice & Content Strategy | Um estado persistido tem um rótulo de referência, com o mesmo verbo na ação, confirmação e guia. | DS-01, quatro estados, dois ambientes e comunicação de publicação independente. |
| Layout e Cartões e listas | Em listas operacionais, manter visíveis as diferenças que orientam a decisão. Resumos globais cedem espaço à tarefa filtrada. | DS-02 e DS-03, fila e homônimos em 390, 768, 1024 e 1440 px. |
| Campos e Navegação | Posicionar o link de ajuda junto à decisão, com rótulo da tarefa. Conservar dados já informados e impedir o envio de valores do formulário ao guia. | [Mapa de integração](developer-experience.md), testar com um formulário parcialmente preenchido e com valores sensíveis ocultos. |

Começar pelos componentes existentes. Concentrar variações visuais nas composições compartilhadas e manter as rotas no painel proprietário. Caso haja alteração de tokens, regenerar o tema a partir do documento, conferir o diff e executar `npm run design:check` e `npm run test:stories`. O documento raiz e a interface continuam inalterados nesta etapa.

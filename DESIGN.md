---
version: alpha
name: He4rt ID
description: Identidade e interação compartilhada entre o painel do usuário e o painel administrativo.
---

# He4rt ID

## Overview

Quem entra no app deve reconhecer a mesma aplicação ao abrir a administração. Os dois painéis compartilham marca, tipografia, foco, significado das cores e comportamento dos controles. O espaço disponível e a frequência das tarefas orientam a densidade.

O He4rt ID usa o tema escuro e densidade confortável na conta e compacta no Admin. A documentação usa densidade confortável, inicia no escuro e permite o tema claro. O starter inicia no claro, confortável no app e compacto na administração. Aplique o contexto na raiz para incluir menus e diálogos.

O azul da ação principal usa texto branco no modo claro e texto escuro no modo escuro. Para adaptar o starter a uma marca, comece pelo par de cores da ação e confira os dois modos antes de mudar componentes.

## Colors

As cores de equipe identificam os avatares nos dois painéis. Mostre também o nome e marque a opção selecionada com um ícone.

Reserve as cores de estado para indicar uma situação. Acompanhe a cor com texto ou ícone e marque links em texto corrido com sublinhado.

O He4rt ID usa `data-panel="he4rt-id"` quando a central de identidade está ativa. Nesse modo o roxo Community Purple identifica a conta compartilhada e o fundo escuro mantém continuidade com a central.

O painel de documentação usa `data-panel="docs"` com densidade confortável. Para leituras longas no modo escuro, use fundo neutro quente, texto suave e títulos mais claros. Sublinhe os links no texto e reserve a cor de destaque para a navegação ativa, o foco e os links sob o ponteiro.

Reserve o destaque para a ação principal de cada tarefa. Use superfícies para agrupar informações relacionadas. Toda mensagem de estado precisa de texto compreensível sem depender da cor.

```yaml
colors:
  identity: "#B699FF"
  primary: "#1D4ED8"
  on-primary: "#FFFFFF"
  primary-dark: "#93B4FF"
  on-primary-dark: "#0D1E45"
  docs:
    background: "#111110"
    heading: "#EEEEEC"
    body: "#B8B5AE"
    surface: "#191918"
    border: "#393936"
  team:
    blue: "{colors.primary}"
    violet: "#6D28D9"
    rose: "#BE123C"
    orange: "#C2410C"
    green: "#15803D"
    teal: "#0F766E"
  light:
    border: "#E2E2E6"
    success: "#22C55E"
    warning: "#F59E0B"
    muted: "#56565F"
    danger: "#B42336"
    background: "#F5F5F5"
    on-background: "#18181B"
    surface: "#FFFFFF"
    on-surface: "#18181B"
  dark:
    border: "#39393F"
    success: "#4ADE80"
    warning: "#FBBF24"
    muted: "#B4B4BF"
    danger: "#FF98A1"
    background: "#101012"
    on-background: "#FAFAFA"
    surface: "#18181B"
    on-surface: "#FAFAFA"
```

## Typography

Use `Typography` do design system para o texto da interface. Use `Typography.Heading` com nível 1 para o título da página, 2 para seções e 3 para os itens de uma seção. Escolha o nível pela hierarquia do conteúdo. Nunca escreva títulos HTML diretamente no JSX, inclusive em funções de renderização e exemplos.

Reserve a classe `ds-hero-title` para o título das páginas públicas de apresentação: a entrada do ID e o guia de Developers.

Nos artigos da documentação, use Outfit em peso regular, com entrelinha ampla. Deixe mais espaço antes de uma seção do que entre parágrafos. Mantenha os exemplos de código em fonte monoespaçada.

Use `Typography.Paragraph` para o texto principal, `size="sm"` para descrições e `size="xs"` para legendas. Use `color="muted"` para texto secundário, `Typography.Code` para código e algarismos tabulares para comparar valores. Mantenha os títulos curtos e permita a quebra de linha em telas estreitas.

```yaml
typography:
  body:
    fontFamily: "Inter Variable"
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  hero-title:
    fontFamily: "Inter Variable"
    fontSize: 4.5rem
    fontWeight: 700
    lineHeight: 1.06
  page-title:
    fontFamily: "Inter Variable"
    fontSize: 1.875rem
    fontWeight: 600
    lineHeight: 1.2
  section-title:
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.5
  item-title:
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.5
  body-sm:
    fontSize: 0.875rem
    lineHeight: 1.5
  body-xs:
    fontSize: 0.75rem
    lineHeight: 1.5
  docs-body:
    fontFamily: "Outfit Variable"
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.8
```

## Layout

Use o espaçamento confortável no resumo da conta e nos formulários de acesso. A administração pode usar o espaçamento compacto em listas e cartões com ações recorrentes. Preserve a área de toque e o espaço para erros nos dois painéis.

```yaml
spacing:
  comfortable: 24px
  compact: 16px
```

## Elevation & Depth

Agrupe seções com mudança de superfície e bordas discretas. Reserve sombras para elementos flutuantes. Menus e diálogos devem acompanhar o modo de cor da página que os abriu.

## Shapes

Mantenha uma escala comum para campos, cartões e ações. Use formas circulares para avatares e indicadores.

```yaml
rounded:
  base: 8px
  card: 16px
```

## Motion & Micro-interaction

Dê retorno imediato ao pressionar um controle. Em telas de toque, garanta alvos de pelo menos 44 px e mantenha o zoom disponível. Abra menus pelo teclado sem animar o conteúdo. Ao abrir um diálogo, direcione o foco para dentro dele. Ao fechar, devolva o foco ao controle de origem quando ele ainda existir. Com redução de movimento ativa, preserve o feedback de estado sem deslocamento animado.

Reserve o movimento `scene` para a demonstração da entrada do ID, quando um objeto muda de lugar para explicar o que aconteceu. A história avança sozinha quando aparece na tela, oferece pausa e para no último quadro. Com redução de movimento, a pessoa avança pelas barras. Cada quadro precisa fazer sentido parado.

```yaml
motion:
  state-change:
    duration: 120ms
    timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)"
  press:
    duration: 100ms
    timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)"
  surface-enter:
    duration: 180ms
    timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)"
  scene:
    duration: 480ms
    timingFunction: "cubic-bezier(0.65, 0, 0.35, 1)"
```

## Voice & Content Strategy

Escreva em português do Brasil. Nomeie a ação com verbo e objeto, como “Salvar alterações”. Em caso de erro, indique o que aconteceu e como corrigir. Antes de mudar uma configuração global, deixe claro quem será afetado.

Use “Em análise”, “Ativa”, “Recusada” e “Desativada” para a situação de uma aplicação em todos os painéis e guias. Indique o ambiente (“Teste” ou “Produção”) e a publicação da página separadamente. Repita o verbo da ação na confirmação. Diferencie “Minhas aplicações” da página pública “Conhecer a integração”.

## Components

Antes de criar uma tela, consulte o catálogo. Use as composições compartilhadas e os componentes de `@/components/ui` sempre que atenderem à tarefa. Use as partes próprias de cada componente para rótulos, ajuda, erros e títulos de diálogos. Preserve os elementos semânticos de navegação, estrutura e dados.

### Ações

Mantenha o rótulo e a largura do botão durante o envio. Exiba o progresso da ação acionada e bloqueie o envio duplicado. Em formulários com mais de uma ação, preserve a operação escolhida.

Em botões agrupados, acompanhe os cantos externos do grupo e mantenha a junção reta. Para ações dentro de campos e blocos de código, use `button-inset` com a variante `ghost`. O fundo e o foco ficam dentro da borda sem reduzir a área de toque.

Em linhas expansíveis, deixe espaço entre as bordas, o rótulo e a seta. Confira o alinhamento com a linha fechada, aberta, sob o ponteiro e com foco pelo teclado.

### Campos

Exiba o rótulo acima do controle e a mensagem perto do campo. Ao enviar dados inválidos, coloque o foco no primeiro erro. Preserve entradas não sensíveis.

Ofereça ajuda junto à decisão com um link para a seção do guia que explica a tarefa. Em formulários e telas com credenciais, indique a abertura em nova aba, preserve o trabalho e omita parâmetros, segredos e a origem da visita.

### Navegação

Mantenha visível a seção atual. A barra lateral pode recolher os rótulos quando o espaço é curto. No celular, abra a navegação sobre o conteúdo e permita fechá-la pelo botão, por toque fora dela ou pela tecla Escape.

Reserve espaço para o cabeçalho fixo ao rolar até o foco ou uma seção. Permita saltar a navegação longa pelo teclado. Ao voltar de um detalhe, recupere a busca e o item de origem.

### Cartões e listas

Em filas filtradas, dê prioridade aos resultados sobre resumos globais. Mostre o domínio, o ambiente e uma referência pública que diferencie nomes iguais. Inclua o alvo no nome acessível da ação e no diálogo de confirmação.

O painel escolhe entre as duas densidades. A leitura da informação, a ordem do teclado e a posição relativa das ações permanecem previsíveis. Em listas vazias, explique se faltam dados ou se um filtro escondeu os resultados.

```yaml
components:
  team-blue:
    backgroundColor: "{colors.team.blue}"
    textColor: "{colors.on-primary}"
  team-violet:
    backgroundColor: "{colors.team.violet}"
    textColor: "{colors.on-primary}"
  team-rose:
    backgroundColor: "{colors.team.rose}"
    textColor: "{colors.on-primary}"
  team-orange:
    backgroundColor: "{colors.team.orange}"
    textColor: "{colors.on-primary}"
  team-green:
    backgroundColor: "{colors.team.green}"
    textColor: "{colors.on-primary}"
  team-teal:
    backgroundColor: "{colors.team.teal}"
    textColor: "{colors.on-primary}"
  button-identity:
    backgroundColor: "{colors.identity}"
    textColor: "{colors.dark.background}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.on-primary-dark}"
  description-light:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.muted}"
  description-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.muted}"
  button-danger-light:
    backgroundColor: "{colors.light.danger}"
    textColor: "{colors.light.surface}"
  button-danger-dark:
    backgroundColor: "{colors.dark.danger}"
    textColor: "{colors.dark.surface}"
  separator-light:
    backgroundColor: "{colors.light.border}"
  badge-success-light:
    backgroundColor: "{colors.light.success}"
    textColor: "{colors.light.on-surface}"
  badge-warning-light:
    backgroundColor: "{colors.light.warning}"
    textColor: "{colors.light.on-surface}"
  page-light:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.on-background}"
  separator-dark:
    backgroundColor: "{colors.dark.border}"
  badge-success-dark:
    backgroundColor: "{colors.dark.success}"
    textColor: "{colors.light.on-surface}"
  badge-warning-dark:
    backgroundColor: "{colors.dark.warning}"
    textColor: "{colors.light.on-surface}"
  page-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.on-background}"
  docs-page-dark:
    backgroundColor: "{colors.docs.background}"
    textColor: "{colors.docs.heading}"
  docs-prose-dark:
    backgroundColor: "{colors.docs.background}"
    textColor: "{colors.docs.body}"
  docs-separator-dark:
    backgroundColor: "{colors.docs.border}"
  docs-code-dark:
    backgroundColor: "{colors.docs.surface}"
    textColor: "{colors.docs.heading}"
  card-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.card}"
  card-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.on-surface}"
    rounded: "{rounded.card}"
  panel-content:
    padding: "{spacing.comfortable}"
  panel-content-compact:
    padding: "{spacing.compact}"
```

## Do's and Don'ts

- Teste os dois modos de cor e as duas densidades no catálogo de componentes.
- Confira o foco visível, a ordem de navegação, o toque e as mensagens de validação.
- Use os componentes públicos do design system nos painéis.
- Evite cores fixas nas páginas e duplicação de controles para mudar apenas o espaçamento.

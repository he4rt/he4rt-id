# Catálogo de componentes

Leia [DESIGN.md](../DESIGN.md) antes de alterar qualquer tela. Use `Typography.Heading` com `level` explícito, `Typography.Paragraph` e `Typography.Code`. Para campos, diálogos e cartões, preserve os componentes semânticos da UI base. O lint bloqueia títulos e controles HTML escritos diretamente no JSX.

Execute `npm run storybook` e abra [Identidade visual](http://127.0.0.1:6006/?path=/story/fundamentos-identidade-visual--overview). Use a barra superior para alternar cor e densidade. Procure o nome de um componente na busca. Os exemplos incluem controles editáveis, código e inspeção de acessibilidade.

## Componentes prontos

Cada nome abaixo corresponde ao arquivo em kebab-case na pasta indicada. Por exemplo, `MoneyInput` fica em `@/components/forms/money-input`.

| Pasta | Componente | Comportamento |
| --- | --- | --- |
| [forms](../resources/js/components/forms) | [TextInput](../resources/js/components/forms/text-input.tsx) | Rótulo, ajuda, erro do Inertia, prefixo, sufixo e ação opcional |
| forms | [PasswordInput](../resources/js/components/forms/password-input.tsx) | Revelar ou ocultar a senha e anunciar o estado |
| forms | [MoneyInput](../resources/js/components/forms/money-input.tsx) | Edição em reais e valor decimal no formulário |
| forms | [SubmitButton](../resources/js/components/forms/submit-button.tsx) | Preservar o rótulo e a operação durante o envio |
| forms | [FormFields](../resources/js/components/forms/form-fields.tsx) | Mover o foco para o primeiro controle inválido |
| forms | [FormSection](../resources/js/components/forms/form-section.tsx) | Agrupar título, instruções e campos conforme a largura do painel |
| [data-display](../resources/js/components/data-display) | DataTable | Busca, ordenação e paginação local de registros já carregados |
| data-display | StatusBadge | Estado com texto, ícone e cor |
| data-display | MetricCard | Indicador com valor tabular, ícone e descrição opcional |
| [feedback](../resources/js/components/feedback) | StatusAlert | Mensagem de estado ou erro anunciada por leitores de tela |
| feedback | EmptyState | Explicar a ausência de resultados e oferecer uma ação |
| [components](../resources/js/components) | ErrorPage | Explicar um erro HTTP em português e oferecer a volta ao início ou uma nova tentativa |
| components | [HeartMark](../resources/js/components/heart-mark.tsx) | Símbolo do He4rt ID na cor de destaque do painel |
| [navigation](../resources/js/components/navigation) | ResultsPagination | Navegar por páginas com contagem de resultados |
| navigation | [PanelSidebar](../resources/js/components/navigation/panel-sidebar.tsx) | Barra recolhível em telas grandes, menu sobreposto nas menores e indicação da página atual |
| [overlays](../resources/js/components/overlays) | ConfirmDialog | Cancelamento, confirmação assíncrona, bloqueio de envio duplicado e nova tentativa |
| [layouts](../resources/js/components/layouts) | PageHeader | Contexto, título, descrição e ações responsivas |

Para tabelas grandes, filtre e pagine no servidor. O painel deve controlar as consultas do Inertia. Os [exemplos de composição](../resources/stories/patterns) usam dados locais fictícios.

## Primitivos

Use os [módulos públicos](../resources/js/components/ui) por nome. Por exemplo, `import { Button, buttonVariants } from '@/components/ui/button'`. O mesmo módulo expõe os tipos e as partes do controle quando disponíveis. Use `buttonVariants` para aplicar a aparência a um link do Inertia.

| Exemplos interativos | API disponível |
| --- | --- |
| [Botões](../resources/stories/ui/button.stories.tsx) e [ações](../resources/stories/ui/actions.stories.tsx) | Button, ButtonGroup, CloseButton, ToggleButton, ToggleButtonGroup, Toolbar |
| [Campos](../resources/stories/ui/form.stories.tsx) | Form, Fieldset, TextField, Input, InputGroup, InputOTP, TextArea, NumberField, SearchField, Label, Description, FieldError |
| [Controles](../resources/stories/ui/controls.stories.tsx) | Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SwitchGroup, Slider |
| [Seleção](../resources/stories/ui/selection.stories.tsx) | Autocomplete, ComboBox, Select, ListBox, ListBoxItem, ListBoxSection, Tag, TagGroup, Dropdown, Menu, MenuItem, MenuSection, Header, EmptyState, ErrorMessage |
| [Calendário e hora](../resources/stories/ui/dates.stories.tsx) | Calendar, CalendarYearPicker, RangeCalendar, DateField, DatePicker, DateRangePicker, TimeField |
| [Cores](../resources/stories/ui/colors.stories.tsx) | ColorPicker, ColorArea, ColorSlider, ColorField, ColorSwatch, ColorSwatchPicker |
| [Navegação](../resources/stories/ui/navigation.stories.tsx) | Breadcrumbs, Link, Pagination, Tabs, Accordion, Disclosure, DisclosureGroup |
| [Estrutura](../resources/stories/ui/layout.stories.tsx) | Card, Surface, ScrollShadow, Kbd, Separator, Typography |
| [Apresentação](../resources/stories/ui/display.stories.tsx) | Avatar, AvatarGroup, Badge, Chip, Table |
| [Retorno ao usuário](../resources/stories/ui/feedback.stories.tsx) | Alert, Spinner, Skeleton, ProgressBar, ProgressCircle, Meter |
| [Sobreposições](../resources/stories/ui/overlays.stories.tsx) | AlertDialog, Drawer, Modal, Sheet, Popover, Tooltip, Toast |

O [módulo de idioma](../resources/js/components/ui/i18n.ts) expõe `I18nProvider` e `useLocale`. Datas e valores monetários nos exemplos usam a localidade brasileira.

## Aparência própria

Em geral, comece pelas variantes prontas. Se a composição pedir outra estrutura, [ui/headless](../resources/js/components/ui/headless.ts) oferece Button, ToggleButton, ToggleButtonGroup, Checkbox, CheckboxGroup, Switch, Radio, RadioGroup e Label sem o estilo do HeroUI. O [seletor de visualização](../resources/stories/foundations/headless.stories.tsx) mostra como estilizar o foco e a seleção preservando a navegação por setas.

## Exemplos completos

- [Identidade visual](../resources/stories/foundations/identity.stories.tsx) combina paleta, tipografia, espaçamento e preferências.
- [Equipe](../resources/stories/patterns/dashboard.stories.tsx) combina indicadores, filtros e tabela.
- [Formulários](../resources/stories/forms) cobrem validação, submissão e preenchimento por teclado.

### Identidade de equipe

[`TeamFields` e `TeamAvatar`](../resources/stories/forms/team-fields.stories.tsx) compartilham nome, identificador e cor entre os painéis. O formulário sugere o identificador até a primeira edição manual. A prévia usa o mesmo avatar do menu.

[`TeamMembers` e `ConfirmVisit`](../resources/stories/forms/team-members.stories.tsx) exibem o diretório e as confirmações de gestão. Sem as URLs de ação, o diretório é somente leitura. As páginas fornecem os destinos e as políticas do domínio verificam as permissões no servidor.

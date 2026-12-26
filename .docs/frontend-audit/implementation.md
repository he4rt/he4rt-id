# Revisão aplicada em 26 de dezembro de 2026

A [auditoria original](README.md) descreve `931bd17`. Esta rodada implementou as mudanças da [ordem de trabalho](implementation-roadmap.md) até `ae5d8ab`. O [contrato de regressão](acceptance-criteria.md) separa os testes de interface da validação com pessoas.

## O que conferir primeiro

| Tarefa | Antes | Observado no Chromium |
|---|---|---|
| Ir de uma conta aos apps publicados | Buscar pelo número 2 trazia 34 coincidências | Um link trouxe os 20 cadastros do titular e permitiu voltar à conta. As 88 autorizações e os 334 eventos da amostra são conjuntos distintos. |
| Consultar a fila em 1440 px | Um cadastro inteiro | Cinco cadastros inteiros. Em 390 px, o primeiro domínio apareceu a 584 px do topo. A decisão individual exige abrir os dados completos. |
| Buscar “Aplicação aprovada” | Zero resultados | 1.000 resultados. Operação, operador, alvo e data combinados retornaram os mesmos sete registros da consulta SQL. |
| Chegar ao guia MCP com 88 conexões | 113 Tab | 7 Tab, também com a conta vazia. A busca inclui os registros fora da prévia de cinco. |
| Consultar a regra de retorno | Quatro ações, saindo da tarefa | Uma ação abre a seção em outra aba. O formulário mantém os valores. |
| Percorrer Admin e cadastro nas docs em sentido inverso | 9 alvos totalmente cobertos em 277 paradas | Nenhum em 330 paradas. Foram mais 330 no sentido direto, também sem ocultação. |

## Caminhos de regressão

- **R01, R02, R07 e R11.** Cancelar a senha devolve a navegação e mantém Tokens protegido. Conferimos avisos e efeitos sobre sessões, API e MCP em [testes de conta](../../crates/panels/panel-app/tests/account_connections.rs). Com dois tokens homônimos, a revogação mudou as respostas da API de 200 e 200 para 401 e 200. As listas com 1 e 12 conexões usaram respostas simuladas. As de 0 e 88 usaram SQLite.
- **R03, R08, R09 e R10.** O rodapé trouxe o intervalo 9–16 de 20 com foco. A retirada do último item da página foi simulada no Chromium. Os [testes de Admin](../../crates/panels/panel-admin/tests/identity_operations.rs) e a [aprovação real em base de teste](../../tests/browser/identity.mjs) cobrem gravações e permissões.
- **R04, R06 e R13.** O salto de teclado alcança a cópia de Markdown. Os 22 destinos da [matriz](developer-experience.md#referências-de-integração-dentro-do-app) ficaram visíveis nas quatro larguras, inclusive ao mudar de seção com acentos. [Docs](../../tests/browser/docs.mjs), [MCP](../../tests/browser/mcp.mjs) e [Laravel](../../tests/browser/laravel.mjs) exercitam links, busca, texto integral, recusa e novo login com o mesmo identificador. Instalação via Composer com repositório local e versão `@dev`.
- **R05, R12 e R14.** Conferimos conflito de projeto, passagem de 19 a 20 aplicações, bloqueio do próximo cadastro e rascunhos indisponíveis. Dois pedidos MCP independentes conservaram as decisões. Duas abas do mesmo pedido só conseguiram decidir uma vez. O servidor guarda até oito pedidos por dez minutos no cache da sessão. Instâncias distintas devem compartilhar o cache. O retorno do detalhe à lista de origem usa o histórico da aba e mantém filtros e foco. Acesso direto e nova aba têm caminho para a lista padrão.
- **R14 e R15 no starter.** Repetimos o retorno em equipes e e-mails. Alterar o texto do usuário ou equipe bloqueou a edição daquele escopo. Duas alterações reais no ambiente descartável gravaram somente a equipe 1 e a conta 2, como esperado.
- **R16.** Conferimos os contextos Starter, He4rt ID, Admin do ID e Documentação no Storybook, incluindo os dois temas do guia. Em diálogo e popover, as variáveis de fundo, destaque e espaçamento repetiram os valores da raiz. Testamos abertura, fechamento e reabertura por toque e teclado.

## Medidas e limites

[Cinco recargas por cenário](evidence/implementation-costs.json) após aquecimento em 1440×900, build local e dados descartáveis conforme o [caderno de teste](evidence/README.md). Em Minha conta com 88 conexões, a mediana de elementos caiu de 1.490 para 324. Os dados Inertia continuam incluindo a lista inteira, com 28.774 bytes nesta amostra. A fila passou de 463 para 725 elementos e de 3.469 para 3.827 bytes com identificação de publicadores e controles de conferência. O volume e os textos das duas massas diferem ligeiramente. Os tempos locais não permitem estimar o desempenho em produção.

A varredura cobriu 88 combinações de perfil, tema e rota em 390, 768, 1024 e 1440 px. O axe-core não encontrou violações nas 352 observações. Em 136, o contraste teve ao menos um resultado inconclusivo, incluindo texto sobre gradientes e código parcialmente fora da área de rolagem. Conferimos também o refluxo em 320 px. Não houve excesso horizontal no documento nem exceções JavaScript nessas 440 observações. O fluxo com segundo fator foi exercitado separadamente.

Passaram 222 testes Rust e 111 de Storybook, formatação, Clippy, tipos, lint, tema e build. A [validação humana](acceptance-criteria.md#validação-humana-proposta), incluindo NVDA e VoiceOver, permanece pendente. Os testes automáticos não atestam conformidade integral nem preferência dos membros.

# Ordem de implementação para discussão

Cada linha é uma entrega revisável. Os testes de comportamento acompanham a mudança que protegem. As dependências estão na coluna “Antes”. A numeração orienta a leitura e permite executar em paralelo trilhas sem dependência.

## 1. Corrigir interrupções e colocar ajuda onde ela faz falta

| Ordem | Entrega | Antes | Por que começar aqui | Prova |
|---|---|---|---|---|
| 01 | Cancelar o pedido de confirmação abandonado, USR-03 | Reprodução do retorno em loop | Recupera a home sem enfraquecer a confirmação | R01 |
| 02 | Explicar impacto em dispositivos, tokens e agentes, USR-02 | Conferir cada handler com sessão de teste | Evita desconexão inesperada | R02 |
| 03 | Compensar cabeçalho fixo no foco e permitir salto ao artigo, A11Y-01/04 | Medir altura por painel | Ensaio em memória já reproduziu a melhoria | R04 |
| 04 | Ancorar resultados e enviar busca visível com o filtro, ADM-02/04 | 03 nos controles do admin | Evita pular itens e perder a busca | R03 |
| 05 | Corrigir campo de projeto duplicado e limite de 20, DEV-02/05 | Testes com projeto implícito e explícito | Impede tentativas sem solução | R05 |
| 06 | Ligar cadastro, retorno e erros às seções de docs, DEV-01 | 03 e matriz de âncoras | Maior ganho de contexto com pouco impacto no layout | R06 |
| 07 | Colocar atalho de MCP no resumo, USR-01 | Verificar estado vazio e conectado | Reduz percurso antes de alterar a listagem | R07 |

## 2. Unir as informações de administração e integração

| Ordem | Entrega | Antes | Resultado esperado | Prova |
|---|---|---|---|---|
| 08 | Padronizar estados, unidades de contagem e rótulos de destino, DS-01, IA-01/03 | Aprovar vocabulário em DESIGN.md | Uma mesma decisão tem o mesmo nome em cada painel | R08, R10, R13 |
| 09 | Consultar publicações por conta e resolver dono em lote no admin, ADM-01 | 08 e políticas de acesso | Caminho reversível por relação exata | R08 |
| 10 | Separar operador, alvo, período e operação na auditoria, ADM-03, A11Y-02 | 04 e 08 | Pesquisar pelo texto visível e voltar à entidade | R09 |
| 11 | Reduzir altura da fila e distinguir homônimos, DS-02/03, A11Y-03 | 03, 08, 09 | Identificar destino e alvo antes de agir | R10, R11 |
| 12 | Manter o recorte da lista de apps ao voltar, DEV-04 | Definir estado por visita | Comparar apps sem refazer a pesquisa | R14 |
| 13 | Estender ajuda a credenciais, OIDC, publicação, tokens e MCP. Preservar links de seção, DEV-01/07, USR-06 | 06 | Mesma seção no guia, no artigo compartilhado e no Markdown correspondente | R06 |
| 14 | Recuperar links antigos de docs e incluir guia Laravel, IA-02, DEV-03 | Confirmar a instalação do pacote e etapa de distribuição | Busca útil para desenvolvedores e agentes | R13 |

## 3. Validar mudanças estruturais e casos menos frequentes

| Ordem | Entrega | Antes | Resultado esperado | Prova |
|---|---|---|---|---|
| 15 | Medir prévia limitada de apps, atalhos e busca global da lista, USR-01 | 07 e teste da árvore com membros | Quantidade de apps deixa de definir o caminho até Agentes | R07 |
| 16 | Referenciar tokens homônimos sem usar segredos, USR-04 | 11 para a identificação acessível | Alvo verificável até a revogação | R11 |
| 17 | Isolar consentimentos por fluxo e indicar rascunho indisponível, USR-05, DEV-06 | Testes de duplicação e expiração | Recuperação sem misturar clientes ou donos | R12 |
| 18 | Representar temas e portais no catálogo, DS-04 | 08 e revisão das regras de design | Conferir o contexto real antes de alterar tokens | R16 |

**Starter em trilha independente.** Corrigir primeiro ADM-05 antes de outras edições de escopos, com R15. Para ADM-06, reaproveitar o critério de retorno de 12 e validar R14 em equipes e e-mails. Não expor os menus do starter na administração do ID.

**Fora da primeira rodada.** Adiar a decisão de criar uma dashboard administrativa, paleta de comandos, mecanismo de busca geral ou novos níveis de navegação. Verificar primeiro se os caminhos específicos resolvem as tarefas nos [testes com participantes](acceptance-criteria.md#validação-humana-proposta). Só adicionar uma superfície se houver tarefa recorrente mal atendida e ganho medido.

[Critérios R01 a R16](acceptance-criteria.md) · [Achados por gravidade](findings.md) · [Desenho proposto](proposed-architecture.md)

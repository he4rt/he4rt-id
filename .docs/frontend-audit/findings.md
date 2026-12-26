# Registro de achados

Os seis recortes descrevem **30 achados distintos**. A coluna Evidência aponta para o diagnóstico completo com perfil, frequência estimada, reprodução, causa provável, alternativa, esforço e aceite. As frequências são hipóteses de exposição por tarefa. Uma falha que sempre ocorre em uma condição rara pode ter impacto alto. O esforço é relativo ao escopo da correção, sem estimativa de prazo.

| Gravidade | Definição | ID e superfícies compartilhadas | Só starter |
|---|---|---:|---:|
| P0 | Bloqueio crítico sem recuperação ou comprometimento demonstrado de segurança | 0 | 0 |
| P1 | Interrupção importante, decisão errada plausível ou barreira séria em tarefa principal | 9 | 1 |
| P2 | Confusão, retrabalho, problema de contexto ou descoberta | 18 | 1 |
| P3 | Refinamento localizado e manutenção preventiva | 1 | 0 |

Uma visita repetida em 4 larguras conta uma vez. Os 195 alertas automáticos tiveram triagem própria. Os problemas entre telas têm um responsável principal e referências cruzadas. Por exemplo, ADM-02 descreve o avanço da página, DS-02 trata da leitura inicial da fila e A11Y-01 trata do foco coberto na navegação reversa. Cada um tem uma prova de correção diferente.

## Prioridade alta

| Evidência | Tarefa afetada e sinal decisivo | Intervenção mínima | Esforço |
|---|---|---|---|
| [USR-03](user-experience.md#usr-03--desistir-da-confirmação-bloqueia-o-retorno-à-home) | Cancelar confirmação deixa Início preso no pedido de senha | Encerrar só a intenção abandonada | Médio |
| [USR-02](user-experience.md#usr-02--sair-dos-outros-dispositivos-desconecta-agentes-sem-aviso) | Sair dos demais dispositivos também encerra MCP, mesmo com uma sessão | Explicar o alcance antes de enviar | Pequeno |
| [ADM-02](admin-experience.md#adm-02--a-próxima-página-abre-perto-do-fim-da-fila) | Avançar na fila abre com até seis linhas anteriores fora de vista | Reposicionar e anunciar o novo intervalo | Pequeno |
| [A11Y-01](accessibility.md#a11y-01--o-cabeçalho-esconde-o-foco-ao-voltar) | Cabeçalho cobre todo o foco em 9 passos reversos | Compensar altura real e testar a rolagem | Pequeno |
| [DEV-02](developer-experience.md#dev-02--p1--a-correção-sugerida-para-projeto-duplicado-pode-falhar-de-novo) | Corrigir Nome não resolve colisão explícita de Projeto | Associar erro ao campo que determina a chave | Pequeno |
| [DEV-01](developer-experience.md#dev-01--p1--a-ajuda-fica-fora-do-trabalho-de-integração) | Cadastro e configuração não ligam às instruções específicas | Abrir a seção da tarefa ao lado do campo | Médio |
| [USR-01](user-experience.md#usr-01--a-lista-de-apps-empurra-o-mcp-para-fora-do-campo-de-visão) | O guia do MCP passa de 7 a 113 Tab com volume | Dar acesso pelo resumo e limitar a prévia | Médio |
| [ADM-01](admin-experience.md#adm-01--o-identificador-do-publicador-não-leva-à-conta) | Número da conta não encontra exatamente os apps publicados | Navegar pelo vínculo de titularidade em ambos os sentidos | Médio |
| [ADM-03](admin-experience.md#adm-03--a-auditoria-não-encontra-o-texto-que-exibe) | Buscar “Aplicação aprovada” retorna 0, a operação interna retorna 1.000 | Filtrar por operação legível, data e papel | Médio |

## Prioridade intermediária

| Evidência | Tarefa afetada | Intervenção mínima | Esforço |
|---|---|---|---|
| [ADM-04](admin-experience.md#adm-04--mudar-a-situação-descarta-o-termo-em-edição) | Combinar situação com texto ainda em edição | Enviar os dois valores visíveis na mesma consulta | Pequeno |
| [IA-03](information-architecture.md#ia-03--ver-acessos-deixa-a-unidade-de-contagem-implícita) | Interpretar 333 eventos como conexões vigentes | Nomear histórico, unidade e escopo | Pequeno |
| [DS-02](design-system.md#ds-02--a-fila-prioriza-totais-sobre-o-endereço-a-validar) | Conferir domínio logo ao abrir a fila no celular | Reduzir totais redundantes e antecipar domínio | Médio |
| [A11Y-02](accessibility.md#a11y-02--links-de-conta-dependem-da-cor-no-histórico) | Reconhecer links de conta em logs | Sublinhar links dentro de texto | Pequeno |
| [A11Y-03](accessibility.md#a11y-03--ações-iguais-perdem-o-alvo-quando-lidas-isoladamente) | Distinguir ações repetidas pela lista de botões | Vincular alvo ao nome acessível e ao diálogo | Pequeno |
| [USR-04](user-experience.md#usr-04--dois-tokens-pessoais-podem-parecer-idênticos-ao-revogar) | Escolher entre tokens de mesmo nome | Dar referência pública estável a cada token | Pequeno |
| [USR-05](user-experience.md#usr-05--duas-abas-de-consentimento-mcp-podem-inutilizar-as-duas-decisões) | Decidir pedidos MCP em duas abas | Isolar os fluxos sem perder o outro pedido | Médio |
| [USR-06](user-experience.md#usr-06--segurança-perde-o-contexto-ao-abrir-tokens) | Localizar tokens e voltar à seção de origem | Manter Segurança ativa e incluir guia de API | Pequeno |
| [DEV-03](developer-experience.md#dev-03--p2--o-sdk-do-repositório-fica-invisível-para-quem-busca-laravel) | Descobrir o SDK via Laravel ou Socialite | Criar artigo verificável e indexado | Médio |
| [DEV-04](developer-experience.md#dev-04--p2--a-volta-explícita-desfaz-a-busca) | Voltar de um app sem perder o recorte | Restaurar busca, filtro e foco | Pequeno |
| [DEV-05](developer-experience.md#dev-05--p2--o-limite-só-interrompe-o-cadastro-depois-do-clique) | Saber que a conta atingiu 20 cadastros | Mostrar limite antes da ação | Pequeno |
| [DEV-06](developer-experience.md#dev-06--p2--um-rascunho-indisponível-parece-um-cadastro-comum) | Distinguir rascunho recusado de cadastro em branco | Explicar a indisponibilidade com opção manual | Médio |
| [DEV-07](developer-experience.md#dev-07--p2--compartilhar-a-seção-devolve-o-leitor-ao-começo) | Compartilhar uma seção da documentação | Preservar âncora conhecida ao copiar | Pequeno |
| [IA-01](information-architecture.md#ia-01--developers-muda-de-destino-entre-superfícies) | Prever o destino de Developers | Separar apresentação, lista própria e metadados | Pequeno |
| [IA-02](information-architecture.md#ia-02--um-artigo-inexistente-perde-o-caminho-de-volta-à-documentação) | Recuperar um link antigo de docs | Oferecer retorno ao índice e busca | Pequeno |
| [DS-01](design-system.md#ds-01--o-mesmo-estado-muda-de-nome-entre-painéis) | Conciliar situação do mesmo app em painéis diferentes | Adotar vocabulário único nos painéis e guias | Pequeno |
| [DS-03](design-system.md#ds-03--linhas-de-projetos-diferentes-podem-parecer-idênticas-no-celular) | Distinguir aplicações homônimas no celular | Expor domínio e diferença entre projetos | Pequeno |
| [A11Y-04](accessibility.md#a11y-04--o-teclado-percorre-a-árvore-inteira-até-o-artigo) | Alcançar o artigo sem atravessar a árvore por teclado | Oferecer salto para o conteúdo | Pequeno |

## Manutenção e escopo separado

| Evidência | Escopo | Intervenção mínima | Esforço |
|---|---|---|---|
| [DS-04](design-system.md#ds-04--o-catálogo-escuro-omite-as-variantes-do-produto) | P3 · Catálogo compartilhado | Exibir temas e densidades reais no Storybook | Pequeno |
| [ADM-05](admin-experience.md#adm-05--edição-de-flag-ainda-usa-o-alvo-anterior) | P1 · Starter, escopo de alteração de flag | Bloquear envio ao alvo anterior até resolver o novo | Pequeno |
| [ADM-06](admin-experience.md#adm-06--retomar-a-pesquisa-após-abrir-um-registro-exige-refazer-filtros) | P2 · Starter, equipes e e-mail | Oferecer retorno ao recorte da lista | Pequeno |

## Como interpretar o risco

O ciclo de confirmação USR-03 permite recuperação confirmando a senha, embora force uma etapa que a pessoa recusou. Em ADM-05, o navegador preparou um pedido para o alvo anterior. Ele foi interceptado e a interface mostrava o alvo resolvido. Não há demonstração de autorização indevida. Estes dois casos justificam P1. Ausência de P0 nesta auditoria de uso não constitui avaliação de segurança.

A avaliação usou as [heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/) para verificar visibilidade de estado, correspondência com o vocabulário da pessoa, liberdade de voltar, consistência, prevenção, reconhecimento, eficiência, hierarquia, recuperação e ajuda. Exemplos rastreáveis, na mesma ordem, são DEV-05, ADM-03, USR-03, DS-01, ADM-05, ADM-01, USR-01, DS-02, DEV-02 e DEV-01.

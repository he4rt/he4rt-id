# Onde cada tarefa começa e aonde leva

**A conta pode usar apps de terceiros, publicar apps próprios e delegar tarefas a agentes.** As três relações coexistem. Na amostra, a mesma pessoa tinha 88 autorizações de apps, 20 cadastros próprios e 333 eventos de acesso. Nenhuma dessas contagens permite inferir as outras duas.

## Mapa atual do ID

Setas representam caminhos disponíveis, inclusive retornos. Linhas pontilhadas marcam transições condicionadas à sessão, à publicação ou à permissão. A fila “Em análise” é um filtro persistido na URL de Aplicações. O starter tem [navegação independente](admin-experience.md) e não é o destino do operador do ID.

```mermaid
flowchart TD
    Home["Entrada pública /"] --> Login["Entrar ou criar conta"]
    Login --> Fator["Validar ou configurar segundo fator"]
    Login --> Recuperar["Recuperar senha"]
    Fator --> Conta["Minha conta /app"]
    Home -. "sessão verificada" .-> Conta
    Home --> Guia["Developers · apresentação /developers"]
    Guia --> Docs["Documentação /docs"]
    Docs -->|"Developers"| Guia
    Docs --> Artigos["17 guias com sumário e Markdown"]
    Artigos -->|"em alguns guias"| Apps
    Guia -. "abrir minhas aplicações" .-> Apps
    Conta --> Perfil["Meu perfil"]
    Conta --> Seg["Segurança · fatores e dispositivos"]
    Seg --> Tokens["Tokens pessoais"]
    Conta --> Conexoes["Aplicações conectadas"]
    Conta --> Agentes["Agentes MCP"]
    Conta --> Atividade["Atividade recente"]
    Agentes --> MCP["Guia MCP"]
    MCP --> Docs
    Conta -->|"Developers"| Apps["Meus cadastros /app/developers"]
    Apps --> Criar["Nova aplicação"]
    Criar --> Detalhe["Cadastro por ambiente"]
    Apps --> Detalhe
    Detalhe --> Config["Projeto, credenciais, teste e atividade"]
    Config -. "publicação ativa" .-> Pagina["Página pública /apps/{client_id}"]
    Conexoes -. "publicação ativa" .-> Pagina
    Pagina --> Guia
    Conta -. "menu da conta, somente admin" .-> Admin["Admin /admin/identity"]
    Admin --> Gestao["Gestão · Contas, Aplicações, Em análise"]
    Admin --> Operacao["Segurança · Acessos, Auditoria, Chaves"]
    Admin -->|"Minha conta"| Conta
```

Os fluxos delegados têm um ponto de entrada próprio. Uma aplicação inicia `/authorize`, pede uma decisão e recebe o retorno registrado. Um cliente MCP abre `/app/mcp/authorize`, com permissões opcionais. O ID pode pedir login antes da decisão. A pessoa gerencia ambos depois em Minha conta. Criar um agente em Developers não é uma etapa desses fluxos.

Fontes do mapa · [rotas do app](../../crates/panels/panel-app/src/routes/mod.rs), [cabeçalho da conta](../../crates/panels/panel-app/resources/js/layouts/identity-layout.tsx), [menu da conta](../../crates/panels/panel-app/resources/js/components/user-menu.tsx), [admin](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/operations-layout.tsx), [índice de artigos](../../crates/panels/panel-docs/resources/markdown/navigation.json).

## Relações e vocabulário

| Objeto ou relação | Pergunta que a pessoa quer responder | Onde verificar e limite a respeitar |
|---|---|---|
| Conta e identidade OIDC | Quem entrou? | O admin busca pelo ID interno. O app externo reconhece o membro pelo par emissor e `sub`. A ponte interna entre conta e publicador faz falta na gestão, como mostra ADM-01. |
| Projeto e cadastro | Qual versão estou configurando? | Developers separa Teste e Produção por cadastro. O ID numérico abre a gestão do dono, o Client ID identifica a integração. A aprovação de produção e a publicação do perfil são decisões distintas. |
| App autorizado | Quem ainda pode consultar minha identidade? | Em Aplicações conectadas o membro vê autorizações para apps ativos. Retirar acesso invalida a autorização do ID. Pode haver uma sessão independente no serviço externo. |
| Atividade | O que aconteceu antes? | O membro vê até oito eventos dos últimos 30 dias. O desenvolvedor vê até 30 do cadastro. O admin consulta eventos de login e consentimento em Acessos. |
| Operação administrativa | Quem alterou o quê? | Em Auditoria, operador e alvo podem ser pessoas diferentes. O assunto da busca pode ser uma conta, um app ou uma chave. |
| Token pessoal, agente e segredo de app | O que devo revogar ou trocar? | O token pessoal atende a CLI em Segurança. O agente aparece em Minha conta com as permissões concedidas. O segredo do app pertence ao cadastro. O MCP não entrega esse segredo. |
| Guia e metadados | Quero aprender a integrar ou configurar uma biblioteca? | A documentação atende leitura e consulta por agente. O link “OpenID Connect” no rodapé público leva a JSON de descoberta. Já no detalhe do app, “Metadados do emissor” descreve esse mesmo destino. |

Base · [leituras da conta](../../crates/panels/panel-app/src/features/account/connections/queries.rs), [consultas do domínio](../../crates/domains/identity/src/queries/mod.rs), [consultas administrativas](../../crates/panels/panel-admin/src/features/identity/operations/queries.rs), [ferramentas MCP](../../crates/domains/identity-mcp/src/tools.rs), [guia de identidade](../../crates/panels/panel-docs/resources/markdown/login/identidade.mdx).

## Travessias observadas

[Registro de navegação](evidence/ia-links.json) em Chromium, build de `931bd17`, bancos sintéticos. Em `screens`, `links` é uma amostra de destinos de navegação, sem listar cada app ou seção. `articles` inclui os links para fora dos artigos. `paths` reproduz as travessias em 390 e 1440 px. O papel `fresh` representa uma nova sessão da conta 2, com dados. Frequências são estimativas condicionais. Não houve observação de usuários reais.

### IA-01 · “Developers” muda de destino entre superfícies

**P2 · desenvolvedor · recorrente ao alternar entre guias e cadastros · esforço pequeno · confiança alta sobre o destino e média sobre a confusão.**

No [artigo de cadastro](../../crates/panels/panel-docs/resources/markdown/apps/registro.mdx), “He4rt Developers” abre a apresentação pública. O mesmo texto no [primeiro login](../../crates/panels/panel-docs/resources/markdown/quickstart.mdx) e em [credenciais](../../crates/panels/panel-docs/resources/markdown/apps/credenciais.mdx) abre a lista privada. O [cabeçalho das docs](../../crates/panels/panel-docs/resources/js/features/documentation/articles/components/header.tsx) usa a rota pública também para quem já entrou. Pelo cabeçalho, chegar à lista custa duas ativações em tela larga e três no celular, incluindo abrir o menu. O link direto no artigo custa uma. Visitantes ainda precisam autenticar.

**Decisão e aceite.** Reservar “Conhecer a integração” para a apresentação e “Minhas aplicações” para a lista, em artigos, menus e Markdown. Usar “Metadados OIDC (JSON)” para a descoberta técnica. Manter o guia público acessível a visitantes. Alterar todo link para a lista exigiria login de quem só quer conhecer o serviço. Testar os dois destinos com e sem sessão e validar o retorno ao painel após login. DEV-01 cobre a travessia inversa, do campo ao guia.

### IA-02 · Um artigo inexistente perde o caminho de volta à documentação

**P2 · leitor de link compartilhado · ocasional em links antigos · esforço pequeno · confiança alta.**

Abrir `/docs/ausente` em aba nova devolveu 404 com `data-panel="he4rt-id"`. A [página de erro](../../resources/js/components/error-page.tsx) só oferece “Voltar ao início”. Como visitante, o caminho testado até o índice foi início → Developers → Documentação. Na sessão verificada, [a raiz redirecionou para Minha conta](../../crates/panels/panel-app/src/features/account/consent/mod.rs#L46). O caminho testado foi início → Ver guia do MCP → marca He4rt ID / Docs. Ambos custaram três ativações, com a rolagem de USR-01 no segundo caso. O problema aparece antes mesmo de buscar um artigo. O [painel de docs](../../crates/panels/panel-docs/src/routes/mod.rs) só registra os artigos conhecidos.

**Decisão e aceite.** Em URL de artigo desconhecida, manter HTTP 404 e oferecer “Abrir documentação” em uma ativação para qualquer sessão, com busca disponível no destino. Redirecionar silenciosamente ao índice ocultaria o link quebrado. Preservar as respostas dos arquivos Markdown e das demais áreas. Testar também um erro fora de `/docs`.

### IA-03 · “Ver acessos” deixa a unidade de contagem implícita

**P2 · suporte e operação · sempre que se investiga uma conta · esforço pequeno · confiança alta na contagem e média na interpretação.**

Em Contas, busque `2` e clique em “Ver acessos”. A [consulta](../../crates/panels/panel-admin/src/features/identity/operations/queries.rs#L116) mostrou “333 resultados”, incluindo vários eventos por aplicação. A mesma conta possuía 88 autorizações de apps ativos. A origem da ambiguidade é a combinação do [rótulo da ação](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/accounts.tsx) com o [título Acessos](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/operations-header.tsx). O histórico inclui recusas e retiradas, portanto contar linhas pode levar a uma resposta errada sobre acessos vigentes.

**Decisão e aceite.** Usar “Ver histórico” na linha e “Histórico de acessos” no destino, com “333 eventos da conta #2”. Explicar onde o próprio membro verifica suas autorizações. Acrescentar um diretório de autorizações para operadores ampliaria a exposição de dados sem necessidade demonstrada. Validar uma conta com várias entradas, uma recusa e uma retirada. A tela deve contar eventos, preservar o filtro e distinguir o responsável pela ação de quem recebeu acesso.

## Como testar a árvore com pessoas

Comparar a árvore atual e a candidata em grupos equivalentes de membros, desenvolvedores e operadores. Usar rótulos sem ícones ou busca na primeira rodada. Distribuir a ordem dos cenários e evitar que a mesma pessoa memorize o destino de uma tarefa repetida. Depois repetir no protótipo com busca e navegação reais.

| Tarefa lida ao participante | Destino ou resposta esperada | Confusão a observar |
|---|---|---|
| “Este clube já não deve receber minha identidade.” | Minha conta → Aplicações conectadas | Tentativa de desativar o cadastro de Developers |
| “Mudei o site que apresento aos membros.” | Minhas aplicações → ambiente correto → Sobre o projeto | Tentativa de editar a autorização pessoal ou o retorno de login |
| “Quero parar de usar o assistente no editor.” | Minha conta → Agentes conectados | Revogar token de terminal ou segredo de app |
| “Preciso conferir como testar no meu computador.” | Documentação → cadastro ou retorno, seção de teste local | Abrir metadados JSON ou cadastrar produção |
| “O clube tentou entrar ontem. Isso prova que ainda tem permissão?” | Histórico de acessos para o evento. Explicar que a autorização atual depende do estado da conexão. | Deduzir acesso vigente pela existência do evento |
| “Quem aprovou o cadastro e quem é o proprietário?” | Auditoria para operador, Aplicações para publicador | Trocar operador, publicador e membro. Registrar o bloqueio atual de ADM-01. |

Registrar primeiro ramo, destino final, retornos, pedidos de ajuda, tempo e explicação da pessoa antes de revelar a resposta. Aceitar rotas alternativas que preservem o objeto e o ambiente. Comparar acertos diretos e erros de objeto por perfil, com numerador e denominador. Investigar qualquer escolha que levaria à revogação errada antes de liberar o fluxo. Esses cenários são hipóteses para pesquisa, sem taxas de sucesso humano medidas.

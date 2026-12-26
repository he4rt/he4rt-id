# Do primeiro cadastro ao login em produção

O fluxo básico funciona. O desenvolvedor consegue cadastrar um app de teste, receber a credencial e fazer duas entradas com a mesma identidade no Laravel. A dificuldade é encontrar a instrução certa **durante** o trabalho. A lista, o cadastro e os cinco detalhes inspecionados têm zero links para o painel de documentação. O guia público e o guia compacto do app atendem necessidades diferentes.

## Como verificamos

Na revisão `931bd17`, usamos Chromium com SQLite isolado e dados fictícios. Em uma conta com 20 apps, lemos as telas de produção ativa e publicada, teste ativo, revisão, rejeição e desativação. Em bases separadas criamos uma conta e apps para exercitar erros e login. O teste [Laravel](../../tests/browser/laravel.mjs) rodou sobre uma cópia do pacote local, instalada via Composer com cache offline. A simulação não mediu uso em produção, tempo humano ou instalação pública pelo Packagist.

- [Aplicações e filtros](evidence/dev-aplicacoes.json) registra altura, posição de “Como integrar” em pixels a partir do topo, quantidade de links de documentação e transições. As quatro larguras foram 390, 768, 1024 e 1440 px. O campo `docs` conta links cujo destino começa com `/docs`. O cadastro medido nesse arquivo é o estado de limite atingido.
- [Artigos e busca](evidence/dev-guias.json) cobre os 17 artigos nas quatro larguras em claro e escuro. Não houve rolagem horizontal na página. As 17 cópias de Markdown coincidiram com a resposta HTTP do artigo. As consultas de busca incluem termos com e sem resultados. Extraímos 74 IDs dos títulos e abrimos cada URL com fragmento a partir de uma página em branco, a 390 e 1440 px. Nas 148 verificações, o topo do título caiu entre 64 px e a borda inferior da janela após carregar as fontes e as imagens.
- A conta sem segundo fator é uma opção da instância local. Não foram realizadas mutações na massa com 20 apps. Testamos geração de URL do playground sem enviá-la ao callback. A revisão de produção, rotação e desativação aqui considera textos, estados e controles da interface. As decisões administrativas estão no [relatório do admin](admin-experience.md).

## Custo das tarefas

Ações abaixo contam acionamentos de controles. Digitação, rolagem e espera são indicadas separadamente. Os percursos partem de uma sessão já autenticada, salvo indicação contrária.

| Objetivo e ponto de partida | Caminho observado | Decisão, feedback e recuperação |
|---|---|---|
| Entender o login a partir de `/developers` | Documentação → Primeiro login, 2 ações no desktop | O exemplo pede uma biblioteca OIDC. Quem usa Laravel não encontra o driver na busca. |
| Criar o primeiro teste em `/app` | Developers → Nova aplicação → Cadastrar aplicação, 3 ações e 2 campos mínimos | Teste vem selecionado. `http://localhost:8000` sem barra gera erro útil no retorno. Informar o caminho válido e reenviar custa mais 1 ação. |
| Configurar o servidor após o cadastro | Copiar Client ID → Copiar Client secret → Já salvei → Configuração do cliente → Copiar oidc.json, 5 ações possíveis | É preciso alternar para o servidor para guardar o segredo. O JSON contém o Client ID e permite economizar uma cópia. O painel avisa sobre a exibição única. |
| Diagnosticar o retorno no detalhe | Configuração do cliente → colar uma URL, 1 ação e 1 campo | O comparador local identificou domínio incorreto. O guia completo de diagnóstico fica fora do fluxo. |
| Distinguir autorização e login | Testar autorização → Gerar URL de teste, 2 ações verificadas. Abrir em nova aba seria a terceira | O playground explica que o estado gerado ali pode ser recusado. Pelo SDK, entrar → recusar → entrar → permitir → entrar novamente comprovou recusa e reuso da identidade. |
| Revisar app de produção e voltar | Produção → digitar sufixo do Client ID → abrir resultado → Minhas aplicações, 3 ações e 1 busca | Voltam os 20 itens. Recuperar a seleção custa outro filtro e a mesma digitação. |
| Publicar e acompanhar | Sobre o projeto → preencher ao menos um campo → marcar publicação → Salvar projeto. No ativo, Ver página pública abre o perfil | O detalhe diferencia aprovação da produção, ativação do teste e exposição da página. O histórico limita a 30 eventos. Atualizar consulta o estado, exceto durante a entrega do segredo. |

## Achados

As frequências abaixo são estimativas condicionadas à tarefa. A confiança se refere ao comportamento observado. Esforço pequeno indica ajuste localizado, médio indica coordenação entre componentes ou camadas.

### DEV-01 · P1 · A ajuda fica fora do trabalho de integração

**Desenvolvedor novo e mantenedor · recorrente em configuração e diagnóstico · confiança alta · esforço médio.** Abra o detalhe, expanda “Guia OpenID Connect” e “Configuração do cliente”. O único destino externo do resumo é o JSON de metadados. [Tela com divergência de domínio](evidence/dev-integracao.png). Em `pages/show.tsx`, a atividade vem antes de `IntegrationGuide`. Na amostra com 30 eventos o título do guia começou em y=1779 no desktop de 900 px e y=2515 no celular de 844 px. No desktop chegamos à orientação pela sequência “Início → Ver guia do MCP → Cadastre a aplicação → Escolha a URL de retorno”. O desvio custou quatro ações e tirou o cadastro de vista.

**Decisão e aceite.** Manter o comparador e o resumo. Oferecer a seção pertinente em uma ação junto ao campo ou à decisão, conforme a matriz abaixo. Só mover o cartão para cima não resolve o erro no formulário. Abrir a ajuda deve preservar os campos, o filtro, o segredo mascarado e a posição da tarefa.

### DEV-02 · P1 · A correção sugerida para projeto duplicado pode falhar de novo

**Dono com dois cadastros · eventual ao repetir ambiente · confiança alta · esforço pequeno.** Crie “Clube do Livro” em Teste. Crie outro app com nome “Clube de sábado”, projeto “Clube do Livro” e o mesmo ambiente. O erro marca Nome com `aria-invalid=true` e deixa Projeto sem indicação. Mudar só o nome e reenviar falha. Mudar o projeto aceita o cadastro, inclusive com o mesmo retorno de teste. [Captura do formulário](evidence/dev-projeto.png).

[register_client.rs](../../crates/domains/identity/src/actions/register_client.rs#L34) compara projeto e ambiente, mas atribui a falha a `name`. A conversão em [requests.rs](../../crates/panels/panel-app/src/features/developers/applications/requests.rs) usa o nome apenas se o projeto faltar. **Aceite.** Com projeto explícito, indicar Projeto e explicar a combinação. Sem projeto, explicar que Nome também identifica o projeto. Uma correção válida deve bastar. Alterar só a frase sob Nome manteria o foco no campo errado.

### DEV-03 · P2 · O SDK do repositório fica invisível para quem busca Laravel

**Integrador Laravel e agente de programação · em cada primeira integração Laravel · confiança alta · esforço médio.** Em `/docs`, pressione Ctrl+K. “Laravel”, “Socialite” e “SDK” retornam zero artigos. “MCP” encontra um. [Busca](evidence/dev-busca.png). O [README do pacote](../../packages/laravel-he4rt-id-sdk/README.md) informa desenvolvimento e primeira publicação pendente. O [catálogo de MDX](../../crates/panels/panel-docs/resources/markdown/navigation.json) alimenta o site e o MCP e não inclui esse conteúdo. O leitor pode tentar implementar a troca por conta própria.

**Aceite.** Documentar uma rota de instalação realmente disponível e testada, requisitos, callback padrão, configuração local do emissor, recusa e segundo login. Os três termos devem alcançar o mesmo artigo, disponível também em Markdown e como recurso MCP. Até lá, sinalizar o estágio do pacote e manter o guia genérico. Um link isolado ao README não seria indexado pelo buscador nem pelo catálogo de recursos.

### DEV-04 · P2 · A volta explícita desfaz a busca

**Mantenedor de vários apps · recorrente ao comparar cadastros · confiança alta · esforço pequeno.** Filtre Produção, busque os seis últimos caracteres de um Client ID e abra o único item. Pelo link “Minhas aplicações” o filtro volta a Todos e a busca fica vazia. [Registro de 1 para 20 itens](evidence/dev-aplicacoes.json). `application-list.tsx` usa estado local e `back-link.tsx` aponta para o índice sem contexto.

**Aceite.** Ao voltar pelo link ou pelo histórico, recuperar filtro, busca e item em foco. Limpar filtros deve devolver os 20. Recordar o estado da visita evita expor termos pesquisados em URLs e logs. Não é preciso adicionar busca global para esse caso.

### DEV-05 · P2 · O limite só interrompe o cadastro depois do clique

**Dono de 20 apps · restrito a contas no teto · confiança alta · esforço pequeno.** No índice com 20 de 20, “Nova aplicação” segue ativa. Ao abrir surge [um aviso sem formulário](evidence/dev-limite.png). A lista considera apenas se existem apps. O bloqueio aparece em `create-application.tsx`. O domínio inclui desativados na contagem.

**Aceite.** Em 19, manter o cadastro. Em 20, explicar junto ao contador que desativar não abre vaga. Mostrar o mesmo motivo em link direto e em cadastro iniciado por agente. Um botão desabilitado sem texto deixa a causa escondida. Não alterar o limite nesta entrega.

### DEV-06 · P2 · Um rascunho indisponível parece um cadastro comum

**Usuário de MCP · eventual após expiração ou troca de conta · confiança alta no link inválido · esforço médio.** Em conta com vaga, abra `/app/developers/create?draft=invalid`. Nome vazio, nenhum alerta e nenhuma referência ao rascunho. [queries.rs](../../crates/panels/panel-app/src/features/developers/applications/queries.rs#L21) combina ausência de parâmetro e recusa na abertura em um único valor vazio. Os casos de expiração e outra conta seguem o mesmo ramo em [draft.rs](../../crates/domains/identity-mcp/src/draft.rs).

**Aceite.** Distinguir visita comum de tentativa sem sucesso. Informar “Este rascunho não está disponível. Peça ao agente um novo link ou preencha os dados aqui.” Oferecer instruções sobre os 15 minutos. Preservar a mesma mensagem em link inválido, expirado ou de outra conta, sem revelar dono ou dados. Bloquear o formulário impediria o caminho manual.

### DEV-07 · P2 · Compartilhar a seção devolve o leitor ao começo

**Membro que ajuda outro desenvolvedor · recorrente ao enviar instruções pontuais · confiança alta · esforço pequeno.** Em “Cadastre a aplicação”, use “Nesta página → Escolha a URL de retorno”. Depois use “Mais opções → Copiar link”. A barra de endereço continha `#escolha-a-url-de-retorno`, mas a cópia terminou em `/docs/apps/registro`. [Comparação](evidence/dev-guias.json). [article-actions.tsx](../../crates/panels/panel-docs/resources/js/features/documentation/articles/components/article-actions.tsx#L57) reconstrói só a URL do artigo.

**Aceite.** Com uma âncora válida, oferecer a cópia daquela seção e testar a chegada em outra aba. Sem seção, copiar o artigo. Aceitar apenas IDs do índice, sem parâmetros ou fragmentos arbitrários. Copiar Markdown deve continuar entregando o artigo completo.

## Referências de integração dentro do app

A matriz é uma proposta de posicionamento. Cada destino abaixo corresponde a um artigo publicado e a um ID do DOM. Quando houver duas referências, exibir a segunda no passo correspondente ou apenas em caso de erro. Não transformar cada tela em um diretório. Os componentes citados ficam em [applications/components](../../crates/panels/panel-app/resources/js/features/developers/applications/components), salvo indicação em contrário.

| Momento | Ação contextual sugerida | Destino no painel de documentação |
|---|---|---|
| `/developers` e lista vazia | Fazer o primeiro login | `/docs/quickstart#prepare-o-projeto` |
| Nova aplicação, projeto e ambiente | Entender cadastro por ambiente | `/docs/apps/registro#preencha-o-formulário` |
| Nova aplicação, URL de retorno | Ver exemplos com localhost e HTTPS | `/docs/apps/registro#escolha-a-url-de-retorno` |
| Sobre o projeto e publicação da página | Ver quais dados ficam públicos | `/docs/apps/registro#apresente-o-projeto` |
| Credenciais recém-emitidas | Guardar o segredo no servidor | `/docs/apps/registro#guarde-as-credenciais` |
| Em revisão | Entender quando o login será liberado | `/docs/apps/registro#saiba-quando-o-login-começa-a-funcionar` |
| Teste ativo e passagem para produção | Registrar a versão de produção | `/docs/apps/publicacao#registre-a-versão-pública` |
| Configuração do cliente, JSON | Configurar a biblioteca OIDC | `/docs/api/discovery#confira-as-opções-da-biblioteca` |
| Conferir URL de retorno | Comparar com a configuração local | `/docs/apps/retorno#confira-o-endereço-no-painel` |
| Testar autorização | Entender o state do teste | `/docs/ajuda/faq#por-que-o-painel-gerou-um-state-diferente-do-meu-app` |
| Após gerar URL de teste | Testar o login pelo app | `/docs/apps/retorno#teste-pelo-seu-app` |
| Guia OIDC, pedido e retorno | Montar o pedido e tratar a resposta | `/docs/api/authorize#monte-o-pedido`, `/docs/api/authorize#trate-o-retorno` |
| Guia OIDC, troca e identidade | Trocar o código e validar o membro | `/docs/api/token#envie-o-formulário`, `/docs/login/identidade#valide-a-resposta-no-servidor` |
| Atividade recente | Diagnosticar falha de integração | `/docs/ajuda/erros#localize-a-falha` |
| Trocar segredo ou desativar | Entender os efeitos antes de confirmar | `/docs/apps/credenciais#troque-o-segredo`, `/docs/apps/credenciais#desative-um-cadastro` |
| Tokens pessoais | Consultar minha conta no terminal | `/docs/api/me#faça-a-consulta` |
| Minha conta, conexão MCP | Configurar o Codex | `/docs/api/mcp#conecte-o-codex` |
| Cadastro preparado com MCP | Entender validade e confirmação | `/docs/api/mcp#experimente-uma-tarefa` |
| Documentação, “Consulte com um agente” | Ler artigos pelo MCP | `/docs/api/mcp#consulte-os-guias` |

**Contrato de navegação proposto.** Centralizar esses destinos em funções de URL do painel. Usar navegação nativa entre bundles. Em formulário, segredo de uso único ou playground, indicar “abre em nova aba” e manter a tarefa intacta. Evitar dados da aplicação, segredos, códigos e parâmetros do rascunho na referência. Para o agente, oferecer o Markdown do artigo e indicar o título da seção. Testar cada link partindo do controle real e confirmar que o título fica visível sob o cabeçalho em celular e desktop, inclusive com acentos. Se faltar um título em um build posterior, o teste deve apontar o controle de origem. O SDK só deve ganhar um destino próprio após haver artigo publicado.

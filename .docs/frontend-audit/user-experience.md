# Experiência do membro

**A prioridade imediata é garantir que uma pessoa consiga voltar ao Início e revisar o que está conectado.** Desistir de gerenciar tokens pode colocar a home em um ciclo de confirmação de senha. Há ainda um efeito inesperado ao encerrar outras sessões e um problema de descoberta do MCP quando a lista de apps cresce.

## Como foi verificado

Revisão do código em `931bd17`, execução integral de [identity.mjs](../../tests/browser/identity.mjs), incluindo [mcp.mjs](../../tests/browser/mcp.mjs), e percursos complementares no Chromium com dados sintéticos. A [ficha de observações](evidence/member-observations.txt) separa as medições com 88 autorizações, o modo com segundo fator e o starter. As frequências indicam exposição estimada por tarefa. Não houve telemetria de produção ou sessões com pessoas reais.

Os caminhos React abaixo partem de [features/account](../../crates/panels/panel-app/resources/js/features/account). Os caminhos Rust de painel partem de [panel-app/src](../../crates/panels/panel-app/src). Nas contagens, um acionamento é um clique ou comando equivalente. Digitar, rolar, aguardar e usar o autenticador são custos adicionais.

## Percursos e estados observados

| Objetivo e condição | Caminho mínimo executado | Resultado e recuperação |
|---|---|---|
| Criar conta com autenticador desde /register | 4 campos, Criar conta, Configurar autenticador, ler QR ou chave no app, preencher código, Confirmar código, Já guardei os códigos | 4 acionamentos mais o app externo. Chega a /app. Dez códigos na primeira configuração. Passkey também exercitada com dispositivo virtual. |
| Entrar com TOTP configurado | E-mail e senha → Entrar → código → Confirmar código | 2 acionamentos e troca para o autenticador. Em aparelho sem a chave, Usar um código de recuperação → preencher → Usar código. Valor inválido teve erro local. Um código válido deixou 9 restantes. |
| Recuperar senha | Entrar → Esqueci minha senha → preencher e-mail → Enviar link | Aviso de teste com correio em log. Link inválido em /reset-password/{token} explica o problema e oferece novo pedido em 1 acionamento. Em outra base, o link do log abriu o formulário nas quatro larguras. Salvar levou ao login e o reuso foi recusado. A entrega externa ficou fora do teste. |
| Atualizar perfil | Início → Meu perfil → escolher ícone → Salvar avatar | 3 acionamentos. Salvar alterações de nome exige senha atual. Ao omiti-la, o foco foi ao campo correto e o nome ficou preservado. Troca de senha com confirmação válida também exercitada. |
| Recuperar fator perdido | Em Segurança, Remover chave → confirmar → configurar autenticador → confirmar código → guardar códigos | O diálogo avisa o efeito da remoção do último método. O retorno foi Segurança, com 10 códigos. Nova geração também passou. |
| Acessar um app | Pedido OIDC com sessão verificada → Permitir acesso | Um consentimento com conta e destino visíveis. Retirada pelo cartão em 2 acionamentos, com aviso sobre sessões externas. O teste confirmou invalidação em /userinfo. Recusa e reautenticação revistas no código de consentimento. |
| Conectar agente | Início → Ver guia do MCP → iniciar no cliente → consentir no navegador | 1 link, 1 troca para o cliente e 1 confirmação, mais 1 seleção se quiser edição. A lista de ferramentas refletiu a escolha. Desconectar agente → Desconectar resultou em 401 na próxima consulta. |
| Criar e revogar token pessoal | Segurança → Gerenciar tokens → preencher e confirmar senha → dar nome → Criar token | 4 acionamentos desde a home, 2 campos quando exigida a senha. Mostrar revela o valor uma vez. Recarregar o removeu. Revogar token → Revogar invalidou o acesso a /api/me. |
| Equipe do starter | Com HE4RT_ID=false, criar conta → criar equipe → Visão geral → Equipe → alterar → excluir e confirmar | Edição funcionou e a exclusão da última equipe voltou à criação. Membros, transferência e saída revistos no código. Equipes ficam fora da navegação do ID por `routes/mod.rs` e `require_starter`. |

## USR-01 · A lista de apps empurra o MCP para fora do campo de visão

**P1 · esforço médio · membro com muitas conexões · exposição em toda visita desse grupo · confiança alta.**

Abrir /app com 0 e 88 autorizações. A 390 × 844, o título do MCP passou de y=760 a **15.479 px** e a atividade recente de y=984 a 15.703. A 1440 × 900 o MCP passou de 681 a 10.845. O filtro local encontrou um app específico e distinguiu zero resultados. Ele filtra aplicativos, por isso descobrir agentes por esse caminho exige saber de antemão que ficam depois da lista. [Exemplo com agente](evidence/member-mcp.png).

Em `connections/pages/index.tsx`, Agents vem depois de Applications. `connections/components/applications.tsx` renderiza todas as concessões. `features/account/connections/queries.rs` limita a atividade aos últimos 8 eventos em 30 dias, sem explicitar a janela na tela. A atividade fica lateral no desktop.

**Proposta e aceite.** Exibir atalhos para Aplicações, Agentes MCP e Atividade junto ao resumo, com contagens e link direto ao [guia MCP](../../crates/panels/panel-docs/resources/markdown/api/mcp.mdx). Limitar a prévia de apps mantendo a busca no conjunto todo. Uma simples inversão empurraria os apps para baixo. Com 0 ou 88 autorizações, alcançar cada seção em até 1 acionamento visível na primeira tela, preservar o foco no destino, mostrar o limite temporal e encontrar o último app por nome ou domínio.

## USR-02 · Sair dos outros dispositivos desconecta agentes sem aviso

**P1 · esforço pequeno de comunicação · membro com MCP · exposição em toda saída coletiva com agente · confiança alta.**

Com agente ativo e apenas a sessão atual, abrir Segurança, informar a senha e clicar em Sair dos outros dispositivos. A mensagem avisa que os tokens pessoais continuam válidos. O agente desapareceu da home e a mesma requisição MCP passou de 200 para 401. [Segurança antes da ação](evidence/member-security.png). Isso exige nova autorização no cliente, mesmo sem outra sessão listada.

`profile/components/session-list.tsx` explica sessões e tokens. [logout_other_devices.rs](../../crates/domains/identity/src/actions/logout_other_devices.rs) chama [revoke_sessions.rs](../../crates/domains/accounts/src/actions/revoke_sessions.rs), que incrementa a versão da identidade conferida em [tokens.rs](../../crates/domains/identity-mcp/src/tokens.rs). Sair de todos e alterar ou redefinir senha também usam essa ação, conforme os handlers.

**Proposta e aceite.** Manter a invalidação e explicar, antes de enviar, o que acontecerá com o navegador atual, os demais dispositivos, tokens pessoais e agentes. Mostrar link para reconectar os agentes afetados. Esconder a ação quando há apenas uma sessão deixaria o efeito opaco nas demais situações. Testar 1 e 2 sessões, com e sem MCP, e conferir cada promessa com as sessões, /api/me e /mcp.

## USR-03 · Desistir da confirmação bloqueia o retorno à home

**P1 · esforço médio · membro sem confirmação recente · exposição ao desistir de gerenciar tokens · confiança alta.**

Segurança → Gerenciar tokens → Voltar para Segurança → Início. O último acionamento reabre [Confirmar senha](evidence/member-return.png). Um novo GET /app repete o desvio. Reproduzido com TOTP em banco novo. A confirmação válida recuperou o caminho na sessão sintética de volume.

O link em `auth/pages/confirm-password.tsx` volta a Segurança. A intenção anterior ainda existe quando [home.rs](../../crates/panels/panel-app/src/features/home/handlers/home.rs) retoma `url.intended`, levando de novo à rota protegida por `RequirePassword`.

**Proposta e aceite.** Oferecer cancelamento explícito que descarte só a intenção da ação abandonada. Evitar limpar toda a sessão, o que interromperia outras jornadas. Após cancelar, Início, recarga e acesso direto devem abrir /app. Nova visita aos tokens deve continuar exigindo a senha. Confirmar precisa retornar ao destino original, inclusive nos fluxos de Developers. Testar também a retomada de OIDC e MCP após login.

## USR-04 · Dois tokens pessoais podem parecer idênticos ao revogar

**P2 · esforço pequeno · membro que usa ferramentas de linha de comando · exposição ocasional · confiança alta.**

Criar dois tokens de mesmo nome no mesmo minuto e dispensar cada segredo. [As linhas ficaram idênticas](evidence/member-duplicate.png), inclusive a validade e o texto de último uso. O diálogo repete o nome. Isso dificulta escolher qual ferramenta perderá acesso.

`profile/components/token-list.tsx` recebe o ID da linha de `features/account/profile/data.rs`, mas só o usa na chave da lista e na ação. **Proposta e aceite.** Exibir referência pública estável desde a emissão até a confirmação e no nome acessível da ação. Bloquear nomes iguais não resolve os registros existentes. Com dois homônimos sem uso, reconhecer e revogar apenas o escolhido, sem revelar parte do segredo.

## USR-05 · Duas abas de consentimento MCP podem inutilizar as duas decisões

**P2 · esforço médio · membro autorizando um cliente · exposição baixa, em pedidos simultâneos · confiança alta no cenário observado.**

Abrir a mesma URL de autorização MCP em duas abas da mesma sessão. Clicar em Conectar agente na primeira e depois na segunda. Ambas retornaram 400 e pediram reinício. O fluxo individual passou. [agents.rs](../../crates/panels/panel-app/src/features/account/consent/handlers/agents.rs) guarda um único pedido e o retira antes de validar o identificador recebido.

**Proposta e aceite.** Separar pedidos temporários por fluxo, com limite e expiração. Para URL duplicada, permitir uma única decisão válida e orientar a aba obsoleta. Uma mensagem genérica de reinício descarta também trabalho válido. Testar duas abas nas duas ordens, inclusive recusa, sem misturar clientes, permissões ou reaproveitar decisões.

## USR-06 · Segurança perde o contexto ao abrir tokens

**P2 · esforço pequeno · membro integrando uma CLI · exposição por visita · confiança alta.**

Na [tela de 2.294 px](evidence/member-security.png), Gerenciar tokens começa em y=1.634 no celular. Ao chegar a [Tokens pessoais](evidence/member-duplicate.png), nenhum link da navegação tem `aria-current`. A descrição inclui o endpoint e a permissão, sem atalho para o exemplo de uso. `layouts/identity-layout.tsx` associa a aba ativa ao prefixo da URL, e `/app/account/tokens` é irmã de Segurança. Ver também `profile/components/token-form.tsx`.

**Proposta e aceite.** Associar explicitamente a rota à seção Segurança e oferecer um atalho inicial para Tokens pessoais. Junto à emissão, ligar ao [guia GET /api/me](../../crates/panels/panel-docs/resources/markdown/api/me.mdx), com explicação da diferença para o MCP. Um menu global novo é dispensável. Acessar o exemplo em 1 ação, sem transportar o token na URL nem perder a tela de emissão antes de guardar o segredo.

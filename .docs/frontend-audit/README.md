# He4rt ID · Auditoria do frontend

**26 de dezembro de 2026 · revisão [931bd17](https://github.com/he4rt/he4rt-id/commit/931bd17) · proposta para revisão**

[Implementação e resultados da nova rodada](implementation.md)

O primeiro investimento recomendado é **facilitar o caminho entre a pessoa, a aplicação e a decisão que ela precisa tomar**. A estrutura atual permite localizar uma conta rapidamente, mas o operador não consegue descobrir pela conta quais apps ela publicou. O desenvolvedor tem 17 guias à disposição, mas nenhum dos cadastros inspecionados oferece um link para eles. E o membro que mais usa o ID precisa atravessar mais controles para acessar os agentes.

[30 achados por prioridade](findings.md) · [Proposta com três esboços](proposed-architecture.md) · [Ordem de execução](implementation-roadmap.md) · [Critérios de aceite](acceptance-criteria.md)

## Decisões para esta revisão

| Decisão recomendada | Evidência que a sustenta | Como confirmar a melhoria |
|---|---|---|
| **Admin** · ligar Conta ↔ Apps publicados e separar histórico de acessos de auditoria | A conta 2 publicou 20 apps. Buscar o número em Aplicações devolveu 34 coincidências. A busca de contas pelo UUID do publicador não localizou a pessoa. [Ver comparação](evidence/admin-filtros.json) | Uma ação em cada sentido, preservando filtros e sem expor dados administrativos ao app. |
| **Integrações** · ajuda junto ao campo ou à ação | O caminho pela home até a seção de retorno custou quatro ações. A [matriz de integração](developer-experience.md#referências-de-integração-dentro-do-app) mapeia 22 destinos existentes. | No [ensaio local](evidence/navigation-trial.json), uma ação abriu o título certo e os três campos continuaram preenchidos nas quatro larguras. |
| **Minha conta** · oferecer acesso a agentes e atividade no resumo | Com 88 autorizações, o título do MCP começou em y=15.479 px no celular. O guia exigiu 113 Tab no desktop. [Ver medições](task-analysis.md) | No ensaio com link no resumo foram 7 Tab, com 0 ou 88 conexões, nas quatro larguras. |
| **Admin e docs** · impedir que o cabeçalho esconda o foco | [Ensaio de teclado](accessibility.md) com 9 focos inteiramente cobertos em 277 passos reversos | O ajuste de rolagem em memória zerou os nove casos no mesmo percurso. |
| **Design** · atualizar regras de densidade, identificação, ajuda e nomenclatura | Só uma pendência inteira em 1440 px. Duas aplicações podem ficar [indistinguíveis em 390 px](evidence/design-par.png). | Revisar [as quatro seções sugeridas para DESIGN.md](design-system.md#alterações-propostas-para-designmd) e testar a fila e os homônimos. |

As três simulações de navegação e foco foram aplicadas apenas no Chromium. Não houve alteração da interface, do DESIGN.md, do banco de desenvolvimento ou da documentação pública.

## O que corrigir primeiro

Começar pela recuperação de tarefas interrompidas. Cancelar a confirmação de senha pode prender a home em um ciclo. Sair dos demais dispositivos desconecta agentes sem aviso. Paginar a fila pode ocultar até seis itens no início da página seguinte. Na criação de app, uma colisão de projeto pode apontar para o campo errado. Essas correções podem seguir enquanto a equipe avalia os novos caminhos de navegação.

**Gravidade.** Nove P1 no ID ou em superfícies compartilhadas. Um P1 adicional é exclusivo do starter, onde a edição de uma flag pode manter o alvo anterior. Há ainda 19 P2 e um P3. Nenhum P0 foi demonstrado. A contagem agrega causas ou tarefas distintas, sem somar ocorrências repetidas do axe.

## Leituras por responsabilidade

| Para revisar | Documento | Abrir uma evidência |
|---|---|---|
| Escopo, rotas, papéis e modos | [Inventário](inventory.md) | [143 registros de rota](evidence/routes.txt) |
| Estrutura e conceitos | [Mapa atual e teste de navegação com pessoas](information-architecture.md) | [Links percorridos](evidence/ia-links.json) |
| Trabalho administrativo | [Administração](admin-experience.md) | [Página 2 da fila](evidence/admin-pagina-2.png) |
| Jornada do membro | [Conta, acesso e agentes](user-experience.md) | [Ciclo de confirmação](evidence/member-return.png) |
| Integração, SDK e guias | [Developers](developer-experience.md) | [Detalhe do app](evidence/dev-integracao.png) |
| Linguagem e densidade | [Design system](design-system.md) | [Fila no celular](evidence/design-densidade.png) |
| Teclado, foco e acessibilidade | [Acessibilidade](accessibility.md) | [Foco no admin](evidence/a11y-admin-390.png) |
| Esforço de interação e escala | [Análise de tarefas](task-analysis.md) | [Amostras de custo](evidence/costs.json) |
| Reproduzir a medição | [Caderno de teste](evidence/README.md) | [348 observações](evidence/browser.ndjson) |

## Alcance da evidência

Seis frentes revisaram código e navegador. Foram mapeados 36 arquivos de página e 87 cenários de rota, estado, perfil ou tema em quatro tamanhos. O fallback de docs ausente cai no app. A entrada própria de erro de docs teve revisão por código. Os testes usaram SQLite descartável com dados sintéticos, incluindo 500 contas, 160 apps, 3.000 eventos de acesso e 1.000 eventos administrativos. O starter e a autenticação com segundo fator também tiveram ambientes próprios.

Passaram 205 testes Rust, 110 testes do Storybook, os testes de design, os fluxos de navegador do ID e do SDK Laravel, a verificação de tipos, o lint e o build. O driver Laravel foi validado com o pacote local. Não houve teste de entrega real de e-mail, distribuição pública do SDK, telemetria, entrevistas, aparelhos físicos ou leitor de tela real. As conclusões sobre compreensão por pessoas ficam em aberto até a [validação humana](acceptance-criteria.md#validação-humana-proposta).

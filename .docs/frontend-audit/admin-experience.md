# Administração • de uma conta à decisão sobre um app

**Prioridade para o ID** — ligar contas e publicações, corrigir a leitura da fila e tornar o histórico pesquisável nos termos exibidos. A navegação atual já oferece acesso direto a todas as seções em tela larga. Uma busca global, sozinha, continuaria sem distinguir quem **publicou** um app, quem **entrou** nele e quem **aprovou** seu cadastro.

## Recorte e evidência

Revisão em `931bd17`, com Chromium e Playwright sobre SQLite descartável. Uma sessão de administrador por modo. A [matriz de telas](evidence/admin-matriz.json) registra HTTP, título, tema, altura e excesso horizontal em 1440×900, 1024×768, 768×1024 e 390×844. As 17 vistas renderizaram sem rolagem horizontal do documento nesses 68 casos. Isso não mede legibilidade, desempenho de produção ou sucesso com pessoas.

| Modo | Cobertura de navegação | Dados e verificações adicionais |
|---|---|---|
| He4rt ID, tema escuro | `/admin/identity` com Contas, Aplicações, Em análise, Acessos, Auditoria e Chaves. `/admin` retornou 404. | 500 contas, 38 suspensas, 160 apps, 20 pendentes, 100 ativos, 20 recusados, 20 desativados, 3.000 acessos e 1.000 registros de auditoria. Filtros, páginas, busca, leitura dos logs, atualização da chave exibida e abertura e cancelamento de seis confirmações. |
| Starter, tema claro | `/admin`, equipes, criação e detalhe, flags, e-mails, detalhe, modelos e teste de e-mail. `/admin/identity` retornou 404. | 2 contas, 37 equipes, 40 mensagens, 30 eventos de entrega e 10 de envio. Consultas, detalhe, retorno, validação de equipe vazia e seleção de escopos. [Registro](evidence/admin-starter.json). |

A [separação das rotas](../../crates/panels/panel-admin/src/routes/mod.rs) é intencional. As telas do starter ficam fora da proposta de navegação do ID. Os temas são os padrões de cada modo. Sem envio de mensagens, aplicação de flags, troca de chave ou mudança de acesso nesta amostra. Os dados sintéticos foram desenhados para medir localização e volume. Um evento de aprovação na massa de teste não explica necessariamente a situação atual da aplicação.

## Caminhos observados

Partida em Contas, desktop com menu aberto. Cada ativação é um clique ou Enter. Preenchimentos ficam separados, sem contar movimentos de ponteiro ou rolagem. Repetições por volume são cálculos sobre os tamanhos observados. [Registro da interação](evidence/admin-tarefas.json).

| Objetivo e dado conhecido | Percurso e custo | Resultado, risco e recuperação |
|---|---|---|
| Encontrar a conta pelo e-mail | Digitar `pessoa160@example.test`, Buscar. 1 preenchimento e 1 ativação. | 1 conta. “Ver acessos” soma 1 ativação e 1 troca de seção, com os 5 eventos da conta. Procurar o mesmo e-mail diretamente em Acessos retorna zero. |
| Saber quais apps a conta publicou | Com a conta localizada, Aplicações, repetir e-mail, Buscar. Mais 2 ativações e 1 preenchimento. | Zero. O identificador necessário está oculto na conta. Acessos descrevem uso. Falta caminho pelo painel para partir da conta e comprovar o conjunto. |
| Avaliar uma pendência conhecida | Em análise, Aprovar. 2 ativações até a confirmação, mais 1 para efetivar. Buscar antes por Client ID acrescenta 1 preenchimento e 1 ativação. | A confirmação mostra o projeto, ambiente, retorno e UUID. Escape cancela. Para 20 registros, há 3 páginas sem filtro adicional. Conferir titularidade do domínio ainda requer evidência externa. |
| Ver trilha do app | Aplicações, Ver auditoria na linha. 2 ativações e 2 mudanças de seção se o app estiver visível. | O link preenche o Client ID. O operador leva à conta. O alvo é texto. Voltar pelo navegador ou copiar o ID para retomar a investigação. |
| Consultar chave atual | Chaves, Atualizar. 2 ativações. | O texto informa o impacto e a janela de 15 minutos. Trocar chave abre outra confirmação, cancelável. Não girar uma chave para testar leitura. |

## Achados do He4rt ID

As frequências abaixo estimam exposição por tipo de tarefa. A confiança se refere à reprodução do comportamento, sem telemetria de frequência ou erros humanos. Os caminhos React citados abaixo ficam em [operations/components](../../crates/panels/panel-admin/resources/js/features/identity/operations/components/). As consultas estão em [queries.rs](../../crates/panels/panel-admin/src/features/identity/operations/queries.rs).

### ADM-01 • O identificador do publicador não leva à conta

**P1 · esforço médio · revisão e suporte · a cada investigação de titularidade · confiança alta.**

Na [fila](evidence/admin-fila.png), copie o identificador de Publicador do app 160. Cole em Contas. A [busca vazia](evidence/admin-publicador.png) impede identificar a [conta correspondente](evidence/admin-conta.png). A [confirmação](evidence/admin-aprovar.png) repete o mesmo dado. No caminho inverso, a conta 2 tem 20 apps. Buscar `2` em Aplicações trouxe 34 correspondências textuais, inclusive o app 152 de outro dono. O UUID exato trouxe os 20 esperados. [Comparação das consultas](evidence/admin-filtros.json).

O [emissor cria um UUID](../../crates/domains/identity/src/issuer/mod.rs) vinculado ao ID interno. A consulta de contas aceita número, nome ou e-mail. A de apps aceita o UUID de dono, nome, projeto, Client ID ou trecho do retorno. Em `accounts.tsx` só há acesso ao histórico de uso e à gestão de suspensão. Em `applications.tsx` falta um caminho para a conta. Isso favorece associações equivocadas durante a decisão.

**Proposta e aceite.** Resolver a relação no servidor, sob autorização administrativa, em lote. Dar uma ação “Apps publicados” por conta e um link “Publicador” com número e nome na revisão. Manter o UUID em detalhes. Uma ativação em cada direção deve levar ao conjunto exato ou à conta correspondente, sem digitação. Testar conta com 0 e 20 apps, nomes repetidos e publicador indisponível. Preservar filtros e página ao voltar. Aumentar os campos da busca textual também ajudaria a descoberta, porém uma coincidência de nome ou URL não comprova a relação. Identificar a conta tampouco comprova domínio. Oferecer no contexto da decisão o [guia de cadastro](../../crates/panels/panel-docs/resources/markdown/apps/registro.mdx) para conferir as regras de retorno.

### ADM-02 • A próxima página abre perto do fim da fila

**P1 · esforço pequeno · operador de revisão · cada avanço em listas longas · confiança alta.**

Na fila de 20 pendências, role até a paginação e ative “Próxima página”. Com o botão trazido à vista pelo Playwright, a primeira linha da página 2 ficou 1.384 px acima da janela [no desktop](evidence/admin-pagina-2.png) e cerca de 2.424 px acima [no celular](evidence/admin-fila-celular.png). Só as linhas 6–8 e 7–8, respectivamente, tocavam a janela. O foco permaneceu no botão. O deslocamento preciso varia com a posição inicial. O risco é pular decisões ao iniciar a leitura.

`directory.tsx` reutiliza `preserveScroll: true` na paginação e nos filtros. [ResultsPagination](../../resources/js/components/navigation/results-pagination.tsx) oferece anterior e próxima depois dos resultados. Em 3.000 acessos são 150 páginas, em 1.000 operações são 50. Sem filtros, chegar à última exige 149 ou 49 avanços.

**Proposta e aceite.** Ao mudar de página, trazer para a vista o início dos resultados e anunciar o intervalo, com foco em um resumo estável. Manter a posição ao voltar de um detalhe. Validar anterior e próxima por toque e teclado nas quatro larguras. O primeiro item da página deve estar visível, inclusive ao sair da última página incompleta. Um salto de página pode complementar a navegação se os testes mostrarem necessidade. Duplicar os botões no topo manteria o problema de orientação após a troca.

### ADM-03 • A auditoria não encontra o texto que exibe

**P1 · esforço médio · investigação de incidentes · a cada consulta por evento ou período · confiança alta.**

Na [auditoria](evidence/admin-auditoria.png), pesquise “Aplicação aprovada”. Zero resultados. Buscar `client.approved` retorna 1.000. Buscar `1` também retorna 1.000 porque o operador da massa é a conta 1. Não há opção para distinguir operador de alvo nem restringir por data. Em Contas, copiar `#160` como exibido também retorna zero. Retirar a cerquilha recupera a consulta por número.

Em [data.rs](../../crates/panels/panel-admin/src/features/identity/operations/data.rs) a operação recebe rótulo localizado. A busca consulta o código interno, o alvo exato ou o ator numérico. `log.tsx` oferece link para o ator, mas não para o alvo. Sem a chave técnica, um resultado vazio é ambíguo.

**Proposta e aceite.** Permitir combinar operação por rótulo, período com fuso explícito, operador e alvo. Normalizar o ID visível com ou sem cerquilha. Oferecer atalhos de contexto para o alvo. Manter URLs de consulta compartilháveis. Com operações mistas e uma mesma pessoa nos dois papéis, conferir totais distintos, período nas viradas de dia e paginação. Para a amostra atual, escolher “Aplicação aprovada” deve recuperar os mesmos 1.000 eventos do código. Mostrar o código em ajuda é uma alternativa curta, insuficiente para separar os papéis.

### ADM-04 • Mudar a situação descarta o termo em edição

**P2 · esforço pequeno · operador de revisão · ao combinar busca e filtro nessa ordem · confiança alta.**

Em “Em análise”, digite `Leitura 160` e selecione “Ativas” antes de clicar em Buscar. O campo esvazia e surgem [100 resultados](evidence/admin-filtros.json). É necessário redigitar o termo. `directory-filters.tsx` usa o termo da última resposta. `directory.tsx` remonta o formulário ao mudar a situação.

**Proposta e aceite.** Submeter a situação e o texto visível em uma única consulta, voltando à página 1. O caso acima deve manter o termo e informar zero resultados. Selecionar “Em análise” novamente deve encontrar o app. Verificar as duas ordens, recarregar a URL e limpar filtros. Um botão único “Aplicar filtros” também resolve, mas acrescenta uma ativação para quem só alterna a situação.

## Achados exclusivos do starter

### ADM-05 • Edição de flag ainda usa o alvo anterior

**P1 · esforço pequeno · configuração · sempre que o operador altera a busca sem reaplicá-la · confiança alta.**

Na página de flags, consulte usuário 2 e equipe `nucleo-15`. Altere o usuário para 1, sem buscar. Na [tela](evidence/admin-escopos.png), o resumo ainda indica 2 e a ação continua disponível. Ao clicar em Ativar na flag de painel compacto, o [POST interceptado antes do servidor](evidence/admin-filtros.json) continha `user_id: 2`. A intenção do operador é incerta, mas o alvo da operação ficou demonstrado. Nenhuma flag foi alterada.

[FlagList](../../crates/panels/panel-admin/resources/js/features/setup/feature-flags/components/flag-list.tsx) mantém o alvo resolvido enquanto [FlagRow](../../crates/panels/panel-admin/resources/js/features/setup/feature-flags/components/flag-row.tsx) usa o valor resolvido na escrita. Bloquear a edição do escopo modificado até atualizar ou desfazer a pesquisa e exibir o alvo junto à ação. Testar número, e-mail e equipe. Trocar o usuário deve impedir o POST antigo, sem afetar flags de equipe. Confirmar todas as operações seria mais intrusivo e não resolveria o desacordo na tela.

### ADM-06 • Retomar a pesquisa após abrir um registro exige refazer filtros

**P2 · esforço pequeno · consulta em série · a cada retorno pelo atalho geral · confiança alta no percurso, média no impacto.**

Procure `nucleo-15` em Equipes ou `Convite 25` em E-mails, abra o detalhe e use o atalho de retorno. Ele leva à listagem completa, como diz seu rótulo. Faltam atalhos para retomar o recorte. [Rotas antes e depois](evidence/admin-starter.json). Os componentes [BackToTeams](../../crates/panels/panel-admin/resources/js/features/setup/teams/components/back-to-teams.tsx) e [BackToMail](../../crates/panels/panel-admin/resources/js/features/setup/mail/components/back-to-mail.tsx) constroem URLs sem parâmetros.

**Proposta e aceite.** Oferecer “Voltar aos resultados” quando o acesso partir de uma lista filtrada, reconstruindo apenas parâmetros válidos da mesma listagem. Preservar busca, página e foco na linha. Manter o atalho geral em acesso direto. Usar apenas o histórico do navegador exige conhecer a origem e não resolve abas novas.

## Decisão sobre a navegação

Manter Gestão e Segurança. Deixar Em análise como atalho da lista filtrada e tornar a relação com Aplicações visível. Os quatro indicadores já são atalhos úteis. Na fila, experimentar uma linha resumida com app, ambiente, publicador, domínio e situação, revelando callback completo e contexto antes da decisão. Na tela larga observada, apenas duas linhas chegam a tocar a primeira janela. No celular, testar a mesma ordem de leitura em cartões. Manter confirmação individual e checagem de estado.

Comparar o protótipo com a linha de base pedindo a operadores que localizem os apps de uma pessoa, verifiquem uma pendência e reconstruam a última decisão. Usar nomes parecidos e alternar a ordem das versões. Registrar acertos de vínculo, itens pulados, consultas repetidas e escopo selecionado antes de considerar paleta de comandos ou busca global.

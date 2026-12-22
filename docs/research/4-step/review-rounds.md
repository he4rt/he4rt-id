# He4rt ID · duas rodadas de revisão do piloto

[Plano do produto](roadmap.md) · [Guia local](../../../apps/id/README.md) · [Matriz de aceitação](../1-step/requirements-matrix.md)

**Objetivo** — encontrar onde uma pessoa pode se perder ou agir sobre a conta errada antes de trocar a infraestrutura. Avaliação em 22/12/2026, com contas sintéticas, Chromium local e o modo de teste por senha. As propostas futuras abaixo são hipóteses para validar com pessoas da comunidade. Não foram feitas entrevistas nem medições de conversão.

## Rodada 1 · chegar à aplicação certa

**Pergunta** — uma pessoa com dois ambientes do mesmo projeto consegue conferir o retorno e operar só o ambiente desejado no celular?

| Before | After | Why |
| --- | --- | --- |
| O formulário e o guia vinham antes dos clientes em uma coluna | Atalho para a lista quando a conta já tem clientes e a tela é estreita | Evita percorrer o cadastro toda vez que alguém volta para buscar uma credencial |
| A tela de emissão mostrava o identificador sem contexto | Nome e ambiente junto do segredo. **Já salvei** devolve foco ao cartão do cliente | Ajuda a distinguir duas credenciais do mesmo projeto. Se houver filtros incompatíveis, o foco volta para a lista |
| A pessoa comparava o callback visualmente | **Configuração do cliente** confere a URL no próprio navegador | Distingue domínio, porta, caminho, fragmento, parâmetros e barra final. O servidor continua sendo a autoridade |
| Os eventos dos clientes apareciam misturados | Ambiente e busca por nome, projeto, domínio ou Client ID filtram a lista e os eventos | Explicita o limite dos 30 eventos recebidos. A ausência no recorte não prova que nunca houve um acesso |
| Retirada de consentimento dependia do nome exibido | Busca por conexão, evento recente quando disponível e domínio na confirmação | Oferece uma segunda pista de identidade e explica o efeito sobre sessões já abertas |
| A fila dependia de escrever `pending` na busca | Os indicadores abrem listas filtradas. Situação e busca se combinam e sobrevivem à revisão | A aplicação aprovada sai da fila e pode ser encontrada em **Ativas** com o mesmo termo |

**Como conferir.** O [teste do Developers](../../../apps/id/test/developers.mjs) registra dois ambientes, valida credenciais distintas, usa o atalho em 390 px e compara o JSON do console ao perfil esperado. O [teste Admin](../../../apps/id/test/admin.mjs) aprova pela fila, volta à aplicação aprovada e abre a auditoria. Os [testes do painel](../../../crates/panels/panel-admin/tests/identity_operations.rs) aplicam o filtro antes da paginação com onze cadastros e cobrem o favorito legado.

**Revisão visual.** Renderizamos Minha conta, Developers e Admin com conteúdo normal, vazio e longo em 320, 390, 768, 1024 e 1440 px. Os 45 casos ficaram sem rolagem horizontal da página. Em cada painel, as confirmações foram abertas, canceladas por toque, reabertas por teclado e fechadas com Escape. O foco voltou ao acionador. As verificações com dados de apresentação foram locais. Os testes de fluxo versionados complementam essa inspeção.

**Ideia para a implementação posterior.** Preparar a ativação do primeiro integrador com uma lista curta de estados verificáveis por cliente. Distinguir cadastro, revisão e primeira troca de código confirmada. O histórico atual registra a decisão de autorização. Não marcar integração concluída a partir dessa decisão. Validar com uma dupla que tenha dois ambientes com o mesmo nome e registrar quantas vezes consulta o ambiente errado antes do primeiro login.

## Rodada 2 · retomar depois de uma falha

**Pergunta** — o que a pessoa ainda pode concluir se o serviço ficar indisponível entre a intenção e a resposta?

| Before | After | Why |
| --- | --- | --- |
| Uma falha ao atualizar deixava incerta a validade da lista | Aviso de dados desatualizados, filtros preservados e nova tentativa pelo botão **Atualizar** | A lista anterior fica legível. Teste, troca de segredo e desativação voltam após atualização bem-sucedida |
| Era preciso copiar o Client ID e navegar entre abas para investigar | **Ver acessos** e **Ver auditoria** levam o identificador certo. A conta também tem atalho para acessos | Reduz trocas de contexto na investigação. Os links continuam passando pelas políticas do Admin |
| O operador podia perder o contexto no último item de uma página | Uma página posterior que fica vazia oferece retorno à primeira página com o mesmo filtro | Evita confundir uma página vazia com uma fila inteira sem registros |

**Cenários reproduzidos.** A suíte do Developers simula uma resposta HTTP 503 na atualização, exige aviso, confere a ausência da ação de rotação e repete a consulta com o mesmo filtro. O [teste do armazenamento](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/test/provider.test.mjs) fecha e reabre um banco temporário e usa duas conexões. Só uma conclui a tentativa. Um segundo caso simula falha do emissor na retirada. Depois de reabrir o banco, a tentativa afetada continua cancelada e a outra conta continua com sua tentativa disponível.

### O que continua em aberto

Na implementação atual, [Store.revoke](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/store.mjs) grava a retirada e cancela as tentativas locais antes de pedir confirmação ao emissor. A [ação Rust](../../../crates/domains/identity/src/actions/revoke_access.rs) grava a atividade de sucesso depois da confirmação. Sem resposta, o pedido local e o estado remoto podem divergir. A suíte não demonstra invalidação remota durante essa falha.

**Ideia para a implementação posterior.** Manter uma intenção durável por conta, cliente e versão da concessão. Bloquear a retomada silenciosa enquanto a intenção não for reconciliada. Consultar o resultado antes de repetir uma operação. Não reaplicar uma retirada antiga a uma concessão mais recente. Distinguir no painel o pedido recebido da confirmação do emissor.

```mermaid
stateDiagram-v2
    [*] --> Registrada
    Registrada --> Confirmada : Emissor confirmou a retirada
    Registrada --> Incerta : Sem resposta
    Incerta --> Confirmada : Concessão original ausente
    Incerta --> Repetir : Concessão original ainda ativa
    Repetir --> Registrada : Mesma operação
    Incerta --> Revisao : Versão não corresponde
    Confirmada --> [*]
```

Esse diagrama descreve o comportamento proposto. Para aceitá-lo, interromper o processo antes e depois da chamada remota, retomar com uma concessão nova e comprovar que a intenção antiga não a revoga. Uma confirmação repetida precisa produzir um único evento de conclusão.

## Evidência para decidir o próximo corte

| Requisitos | Evidência disponível | Falta demonstrar |
| --- | --- | --- |
| 001–002, 014, 016–018 | [Conta e duas abas](../../../apps/id/test/browser.mjs), [dois dispositivos](../../../apps/id/test/sessions.mjs) | Repetição no runtime final com MFA obrigatório e recuperação de fator |
| 003–012, 015 | [Gateway](../../../apps/id/test/gateway.test.mjs), [pedidos e tentativas](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/test/provider.test.mjs), [Clube de teste](../../../apps/id/test/developers.mjs) e [produtos](../../../apps/products/products.test.mjs) | Paridade dos conectores futuros e execução dos perfis de conformidade aplicáveis |
| 013, 019 | [PostgreSQL e duas réplicas](../../../apps/issuer/tests/flow.mjs), [Admin](../../../apps/id/test/admin.mjs) | Revogação durante falha parcial, restauração e prazo residual aprovado. Duas execuções locais registraram a primeira recusa nos dois produtos 44 ms e 35 ms depois da confirmação |
| 020–021 | [Inventário do emissor](../../../apps/issuer/DEPENDENCIES.md) e [job de integração](../../../.github/workflows/ci.yml) | Artefato de release, operação sem Node no ID, resposta a incidentes e aprovação externa |

A coluna de evidência aponta onde começar a revisão por requisito. A aprovação de cada requisito depende do cenário de uso final. Para repetir a suíte completa de navegador, siga o [guia de verificação](../../../apps/id/README.md#verificação-e-limites). O job de CI usa PostgreSQL descartável e testa o gateway, os produtos, o emissor e duas réplicas. As jornadas completas de navegador usam o piloto local e ficam fora desse job.

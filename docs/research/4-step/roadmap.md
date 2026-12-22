# He4rt ID · da demonstração ao primeiro parceiro

**22 de dezembro de 2026 · Plano de produto, fases 4 a 8**
[Estado do piloto](../../../apps/id/README.md) · [Critérios originais](../1-step/requirements-matrix.md) · [Decisões de arquitetura](decisions/) · [Revisões](review-rounds.md)

A fase 4 da **pesquisa** produziu as decisões originais. As fases desta página descrevem a evolução do **produto**. A conta continua centralizada no ID. Cada produto guarda as próprias permissões e referencia a pessoa pelo par `(iss, sub)`. Nenhuma etapa autoriza por si só publicar um serviço ou importar usuários.

**P0 implementado no piloto local.** O [domínio de identidade](../../../crates/domains/identity/src/authorization.rs) controla as tentativas em PostgreSQL. O painel Laravel conduz o consentimento. O [gateway Rust](../../../apps/issuer/src/bin/gateway/) mantém TLS, descoberta, JWKS e processos privados. A [retirada transacional](../../../crates/domains/identity/src/actions/revoke_access.rs) preserva a geração de cada autorização. A próxima integração proposta é um consumidor Laravel para Rust independente. A abertura para pessoas reais continua condicionada aos ensaios de operação.

| Fase | Base observável agora | Prova que libera a etapa seguinte |
| --- | --- | --- |
| [4 · Rust](#4--consolidar-o-runtime-em-rust) | ID em Rust, com lançador Bash e clientes de demonstração em Node | Dois produtos independentes iniciam sessão com o runtime de identidade em Rust, inclusive depois de reinício |
| [5 · Operação](#5--preparar-a-operação) | Suspensão, auditoria e rotação no piloto. Entrega de e-mail em disco | Ensaio de restauração, conformidade, limites de acesso residual e tratamento das dependências aprovados |
| [6 · Integração](#6--validar-a-experiência-de-integração) | Configuração copiável, diagnóstico de callback e conector de demonstração | Uma equipe integra o fluxo do zero usando o guia, sem ajuda de quem escreveu o ID |
| [7 · Produto interno](#7--vincular-o-primeiro-produto) | Academy e Conf simuladas | Uma coorte voluntária preserva os vínculos, papéis e dados do produto e consegue voltar ao login anterior |
| [8 · Parceiro](#8--ensaiar-o-primeiro-parceiro) | Cliente externo simulado com revisão de cadastro | Operação interna aceita, identificação entre setores decidida e ensaio de desligamento concluído |

## 4 · Consolidar o runtime em Rust

**Responsáveis propostos** — Plataforma e mantenedores do ID. A referência de comportamento é o piloto que o navegador consegue exercer. O [ADR do motor](decisions/001-motor-oidc.md) continua condicional.

| Referência anterior | Destino da migração | Contrato que precisa sobreviver |
| --- | --- | --- |
| [store.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/store.mjs) e SQLite | `identity` e migrações na raiz | Tentativa de cinco minutos, vínculo ao navegador, conta imutável após o vínculo, consumo único e retirada por par |
| [provider.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/provider.mjs) e [accounts.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/accounts.mjs) | `src/routes/` para protocolo, `panel-app/account` para consentimento | Preservar `state`, `nonce`, `auth_time`, escopo, URI exata e as respostas de erro. A conta vem da sessão verificada |
| [bridge.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/bridge.mjs) e [cliente Rust](../../../crates/integrations/integration-he4rt/src/client.rs) | Adaptador privado tipado ligado aos processos Rust | Distinguir recusa, indisponibilidade e resultado incerto. Nunca repetir uma emissão só porque expirou o tempo de resposta |
| [keys.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/keys.mjs) e [main.mjs](https://github.com/he4rt/he4rt-id/blob/86feb78f8c69f7a02292200d882356f99c8a35d6/apps/id/main.mjs) | Processos supervisionados e provedor de assinatura isolado | Publicar, confirmar propagação em ambas as réplicas, ativar e retirar. Nunca entregar chave privada a UserInfo |
| [Academy e Conf](../../../apps/products/README.md) em Node | Dois projetos Laravel Rust de demonstração, com cookies e bancos independentes | Um aluno pode ser instrutor na Academy e participante na Conf. O [Clube](../../../apps/products/clube.mjs) permanece como teste de interoperabilidade |

`identity-provider` é um nome candidato caso a orquestração passe a justificar uma crate própria. Começar nas fronteiras existentes. A compilação de React ainda pode usar Node. O critério da fase é operar o serviço publicado sem um processo Node obrigatório.

### Dependências do corte

```mermaid
flowchart LR
    A[Contrato do piloto] --> B[Tentativas em PostgreSQL]
    B --> C[Autorização e consentimento em Rust]
    C --> D[Protocolo e assinatura isolada]
    D --> E[Academy e Conf independentes]
    E --> F[Operação e recuperação]
    A --> G[Guia e exemplos de integração]
    G --> H[Validação por uma segunda equipe]
    F --> I[Coorte interna]
    H --> I
    I --> J[Ensaio com parceiro]
```

Os exemplos e a revisão do guia podem avançar em paralelo à migração. Para iniciar a coorte interna, exigir os resultados de operação e de integração.

### Plano original de entregas reversíveis

1. **Congelar os exemplos.** Reproduzir a [suíte do gateway](../../../apps/id/test/gateway.test.mjs), [navegador](../../../apps/id/test/browser.mjs) e [emissor](../../../apps/issuer/tests/flow.mjs). Comparar status, origem, parâmetros presentes e efeitos persistidos. Descartar valores aleatórios, cookies e tokens da comparação.
2. **Transferir o estado.** Persistir só o hash do vínculo do navegador, ID opaco, cliente, campos validados, conta opcional, etapa e expiração. Vincular e consumir com condição no banco e conferir linhas alteradas. A retirada precisa cancelar as tentativas do par e sobreviver a uma falha do emissor. Importar retiradas e conferir totais antes do corte. Deixar tentativas antigas expirarem ou encaminhá-las ao processo de origem por uma janela limitada. Nunca enviar o mesmo código a dois emissores.
3. **Substituir as rotas por grupos.** Começar por descoberta e JWKS somente leitura. Depois migrar autorização, login adicional e consentimento juntos. Só então mover token, UserInfo, verificação de sessão e comandos locais. Remover a prova HTTP privada quando a última chamada passar a usar a sessão diretamente. Conservar a origem do emissor e a lista explícita de rotas públicas.
4. **Exercitar os consumidores.** Primeiro Academy, depois Conf. Repetir as jornadas com o emissor indisponível, um navegador já autenticado e dois navegadores da mesma pessoa. Manter o conector independente para detectar pressupostos exclusivos de Rust.
5. **Cortar o supervisor.** Inicialização em base vazia e atualização de uma cópia sintética anterior precisam passar. Conferir saúde, desligamento, reinício e logs. Remover o caminho antigo apenas depois do ensaio de retorno.

**Parada** — identidade trocada, dupla emissão, código reutilizável ou autorização retirada que volta a funcionar interrompem o corte. Pausar emissão, descartar tentativas em curso e voltar ao último serviço compatível com as revogações atuais. Se o serviço antigo não entende o estado novo, manter a emissão fechada até reconciliar.

## 5 · Preparar a operação

**Responsáveis propostos** — Operações, Segurança e Contas. Levar uma cópia limpa para homologação privada. O piloto local continua com a exceção de senha solicitada. Credenciais, caixa de teste, chaves e banco locais ficam fora de homologação.

| Decisão a fechar | Experimento e registro necessário | Bloqueio |
| --- | --- | --- |
| Acesso à conta | Em dois dispositivos, ativar um segundo fator, cadastrar uma passkey, perder um dispositivo, recuperar e notificar o titular. Testar e-mail verificado e troca de endereço. Confirmar nova autenticação para operação administrativa sensível | Recuperação contorna o fator exigido ou usa link já consumido |
| Abuso e observabilidade | Testar limites por conta, cliente e origem. Separar recusa de consentimento, indisponibilidade e falha de login. Registrar contagens, latência e referências opacas | Logs com credenciais, códigos, tokens, corpo do e-mail ou URL de recuperação |
| Custódia e dependências | Reavaliar o [inventário](../../../apps/issuer/DEPENDENCIES.md) no artefato de release, com SBOM e licenças. Tratar o [alerta de RSA](https://rustsec.org/advisories/RUSTSEC-2023-0071.html). Ensaiar rotação normal e contenção de comprometimento em provedor de chaves isolado | Achado crítico sem tratamento ou réplica aceita geração retirada |
| Continuidade | Restaurar cópia de banco e referências de chaves em rede isolada, reconciliar revogações posteriores ao backup e ensaiar falha durante a troca. Registrar perda de dados e duração reais | Revogação perdida, privilégios restaurados indevidamente ou objetivos de recuperação sem responsável |
| Interoperabilidade | Rodar os perfis aplicáveis do [OpenID Foundation](https://openid.net/certification/connect_op_testing/) sobre a instância candidata. Anexar versão, opções, omissões, falhas e justificativas | Incompatibilidade obrigatória ou cobertura insuficiente para afirmar conformidade |

**Medição de revogação.** Marcar o commit confirmado da suspensão como origem. Em Academy, Conf e duas réplicas de UserInfo, registrar a última leitura aceita, a última escrita aceita e a primeira rejeição. Repetir em operação normal, com cache, depois de reinício e com uma réplica indisponível. Separar resposta indisponível de recusa confirmada. O teste local atual mede somente a primeira recusa nos dois produtos após a resposta do Admin. Um número isolado não fixa um SLA. Definir e aprovar prazo residual, RPO e RTO antes da abertura.

## 6 · Validar a experiência de integração

**Responsáveis propostos** — Experiência de desenvolvimento e um integrador independente. Usar o [guia executável do Clube](../../../apps/id/README.md#criar-um-projeto-independente) como controle. O perfil inicial é de backend confidencial, código com PKCE S256, autenticação Basic e escopo `openid`. O [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1) fundamenta a comparação exata do retorno no perfil escolhido.

1. Iniciar pelo contrato de configuração existente. A pessoa registra uma aplicação de Teste, salva o segredo no servidor e confere a URL na tela. Quem aprova verifica controle do domínio. A pessoa conclui um login, recusa outro, gira o segredo e retira sua concessão.
2. Entregar primeiro um exemplo de servidor Rust com middleware de sessão. Repetir o contrato no Node de referência e em Laravel PHP. Só extrair SDK após duas integrações reproduzíveis. React recebe a sessão do backend e dispara a navegação. Nenhum segredo de cliente entra no bundle.
3. Cronometrar o tempo de trabalho até o primeiro login separando a espera por aprovação. Registrar em qual campo a pessoa travou e se recuperou sem suporte. Um cadastro aceito ou uma URL gerada não comprova troca do código.

| Contrato de teste para todos os conectores | Resultado esperado |
| --- | --- |
| Login completo e depois nova tentativa | Mesma conta pelo par `(iss, sub)`, tentativa nova e papéis locais inalterados |
| Recusa com `state` válido | Mensagem de cancelamento e sessão local anterior preservada |
| Callback diferente, estado incorreto, audiência ou nonce divergentes | Sem nova sessão. Erro útil e nova tentativa segura |
| Troca de segredo e retirada | Credencial antiga recusada, tokens anteriores rejeitados em ambas as réplicas e nova autorização exigida |
| Segundo ambiente | Credenciais e aprovações independentes. A configuração copiada nunca inclui o segredo |

**Parada** — configuração correta exige leitura do código do ID, segredo no navegador ou permissão local importada pelo SDK. Corrigir o guia ou o adaptador, repetir com outro integrador e manter os pacotes privados.

## 7 · Vincular o primeiro produto

**Responsáveis propostos** — Contas e dono do produto escolhido. Academy é a candidata do ensaio. A aplicação real e a coorte permanecem em aberto. Começar com registros inventados em base isolada.

| Situação | Decisão | Prova de preservação |
| --- | --- | --- |
| Conta antiga sem vínculo | Exigir sessão recente no produto e nova prova no ID. Mostrar as duas contas e pedir confirmação | Mesmo ID local, progresso e permissões após SSO |
| Par já ligado à mesma conta | Tratar como repetição idempotente | Só uma associação persistida |
| Par ligado a outra pessoa ou conta com outro vínculo | Interromper e abrir revisão restrita | Nenhuma conta fundida e nenhuma permissão transferida |
| Dois pedidos simultâneos | Garantir unicidade no banco para o par e para a conta local no escopo escolhido | Apenas uma vinculação concluída |
| Mudança de e-mail | Consultar pelo identificador estável | Conta local e histórico intactos |

O [OIDC Core `5.7](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability) define a referência de identidade. Nunca associar automaticamente por coincidência de e-mail. Manter o login anterior durante a coorte, conferir vínculos e papéis antes e depois e exigir um ensaio de reversão. Ao recuar, bloquear novas adesões e preservar vínculos e histórico sem reabrir sessões suspensas.

## 8 · Ensaiar o primeiro parceiro

**Responsáveis propostos** — Produto, Privacidade e Plataforma. Hoje a tela informa que o mesmo identificador permite correlação entre aplicações. Decidir se haverá identificadores [por setor](https://openid.net/specs/openid-connect-core-1_0.html#PairwiseAlg) e como migrar vínculos existentes antes de admitir publicadores externos. Validar a escolha com duas organizações fictícias.

- **Entrada.** Conferir titular, contato de incidente, controle do domínio e retorno exato de cada ambiente. Revisar manualmente e registrar responsável e evidência. Exibir nome, destino e dados compartilhados no consentimento.
- **Durante o uso.** Repetir testes de isolamento com dois titulares. Nova finalidade ou dado exige nova revisão e consentimento aplicável. Restringir a primeira integração ao perfil já ensaiado.
- **Saída.** Bloquear o cliente, confirmar recusa de novas trocas e de UserInfo, medir a sessão residual do parceiro e registrar quem notificou o titular. A sessão própria e os dados já recebidos dependem do parceiro.
- **Decisão.** Sem controle do domínio, plano de contenção, estratégia de identificação e limite de sessão aceito, manter o cadastro externo restrito ao laboratório. Nenhum SDK, domínio público ou publicador real foi liberado por este plano.

## Como retomar

Para cada entrega, registrar a revisão do código, versão do artefato, dados sintéticos, teste repetível, efeito observado, evidência sanitizada, exceções e pessoa responsável pela decisão. Reavaliar uma etapa se mudarem o emissor, a origem, o modelo de sessão ou o contrato de identidade.

| Fase | Prompt de execução para a próxima sessão |
| --- | --- |
| 4 | Valide o primeiro consumidor independente em Laravel para Rust. Compare o SSO, o isolamento de sessões e a retirada de acesso com os consumidores de referência. |
| 5 | Execute os ensaios de operação em homologação isolada. Relate efeitos observados, limites ainda sem aprovação e evidências que impedem uma abertura. |
| 6 | Entregue o guia e um exemplo ao integrador de teste. Compare o perfil e os erros dos conectores. Registre o tempo de trabalho e os pontos de abandono. |
| 7 | Simule a vinculação com dados sintéticos, conflitos e concorrência. Compare permissões, histórico e retorno ao login legado antes de propor uma coorte. |
| 8 | Simule dois publicadores, revisão, consentimento e desligamento. Documente o acesso residual e a escolha sobre correlação. Mantenha a entrada pública fechada. |

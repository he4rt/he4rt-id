# Do primeiro login à abertura do console

> **Registro histórico.** Para a situação em 22/12/2026, consulte o [plano das fases 4 a 8](roadmap.md) e as [evidências do piloto](review-rounds.md).

[Critérios de aceite](../1-step/requirements-matrix.md) · [Componentes avaliados](../2-step/reuse-matrix.md) · [Resultados atuais](../3-step/results-matrix.md)

**Progresso em 21/12/2026.** A [primeira integração](../3-step/experiments/EXP-007/README.md) evoluiu para a [demonstração com dois produtos](../3-step/experiments/EXP-008/README.md). O cadastro externo também pode ser ensaiado localmente. Permanecem pendentes a revisão completa dos critérios da entrega 2, o teste de suspensão e os controles da entrega 3. O plano abaixo preserva os critérios originais. A demonstração usa somente dados sintéticos.

## 1 · Voltar à Academy depois do cadastro

**Responsáveis e dependências.** Contas, Plataforma e Academy. Partir de uma cópia do [Sycorax](../2-step/implementations/sycorax.md) somente com PostgreSQL e testar [Authkestra 0.16.1](../2-step/implementations/authkestra.md). Primeiro compilar o servidor, aplicar as migrações em banco vazio e executar os testes de conta. O [EXP-005](../3-step/experiments/EXP-005/README.md) chegou apenas à verificação de compilação.

**Teste de parada antes de construir a interação.** Repetir a troca de chaves do [EXP-004](../3-step/experiments/EXP-004/README.md) usando apenas interfaces públicas. Exigir nas duas réplicas de UserInfo verificação das duas gerações sem entregar as chaves privadas ao recurso. Testar audiência, tipo de token, escopo e sujeito. Se exigir fork ou enfraquecer a validação, parar e comparar o Hydra antes de investir na integração da Academy. O teste completo com cache continua na entrega 2.

**Escopo e aceite.** Na proposta, `panel-app/account` conduz o login e o grupo Identity do `panel-id` conduz a decisão de compartilhamento, `accounts` autentica e `identity-provider` associa a decisão ao pedido. A pessoa pode cadastrar-se diretamente sem equipe ou iniciar pela Academy. Nesse caso, a tentativa sobrevive à regeneração da sessão e só retorna ao produto após MFA real e autorização do escopo `openid`. O backend da Academy troca o código com S256 e Basic, valida o ID token via Discovery e JWKS e cria uma sessão local vinculada a `(iss, sub)`.

**Prova para avançar.** Registrar uma execução Playwright de ponta a ponta com TOTP, a versão do binário e o lockfile. Demonstrar em testes HTTP que expiração da tentativa, mudança de conta e MFA incompleto impedem a emissão. Repetir a disputa do [EXP-002](../3-step/experiments/EXP-002/README.md) no armazenamento integrado, com uma única emissão e recusa após reinício. Cobrir REQ-001–012 e 014 neste primeiro cliente.

**Risco e reversão.** Se o banco exigir preservar SQLite ou o fluxo ainda depender de equipe, descartar o ambiente isolado e conservar o login atual da Academy. Reavaliar o adaptador antes de prosseguir. Toda troca de persistência exige nova prova de consumo único.

## 2 · Isolar a Conf e decidir sobre o piloto integrado

**Responsáveis e dependências.** Plataforma, Segurança, responsáveis pela distribuição e pelos dois produtos. Reproduzir a composição e as versões da entrega 1 num banco novo, agora com duas réplicas, credenciais e retornos próprios de cada cliente. Substituir a tentativa única do navegador por correlação por aba, ampliar a política de audiência para os clientes registrados e manter UserInfo como único destinatário dos access tokens. Rever a codificação de segredos Basic antes de ampliar os formatos permitidos.

**Escopo e aceite.** Repetir o [EXP-003](../3-step/experiments/EXP-003/README.md) sem botões simulados. Em duas abas, concluir MFA na primeira e conferir ambos os destinos. A Conf aproveita a sessão central com novo código. Alterar o e-mail preserva o vínculo. Remover o papel de instrutora na Academy deixa as permissões da Conf intactas. Encerrar a sessão da Conf preserva a da Academy. Sair do ID impede novo SSO silencioso.

**Prova para avançar.** Anexar ao registro da decisão uma linha de evidência por critério P de REQ-001–018 e 020, incluindo os controles abaixo.

- Trocar cliente, URI, `state`, nonce ou audiência entre abas e verificar a recusa em cada ponto. Cobrir recusa de consentimento, escopo indevido, `prompt`, `max_age` e `auth_time` após nova prova.
- Repetir o [EXP-004](../3-step/experiments/EXP-004/README.md) com cache real. Durante a rotação normal, ambos os produtos verificam os ID tokens e ambas as réplicas de UserInfo aceitam access tokens vigentes das duas gerações. Confirmar a retirada da chave anterior só após expiração e tolerância.
- Conferir [procedência](../2-step/repositories.md), licenças transitivas e avisos de distribuição do binário. Submeter o resultado e os custos reais de adaptação a revisão independente antes de escolher o motor.

**Risco e reversão.** Se réplicas divergirem ou houver vínculo cruzado, interromper novas emissões, invalidar as sessões de teste afetadas e voltar à última versão verificada. Reabrir a comparação se a correção exigir manter um fork. Aceitar esta entrega permite avaliar um piloto integrado restrito a dados sintéticos.

## 3 · Autorizar operação interna com pessoas reais

**Responsáveis e dependências.** Operações, Segurança e donos dos produtos. Exigir piloto aceito, emissor e origens definitivos confirmados, custódia das chaves definida e responsáveis por atualizações e incidentes identificados.

**Escopo e aceite.** Para REQ-019, aprovar um prazo máximo de acesso residual por produto. Suspender uma conta de teste, bloquear novas emissões e cronometrar até a última ação aceita e a primeira recusada em UserInfo, Academy e Conf. Repetir com uma réplica temporariamente indisponível. Documentar também o destino dos tokens após reuso de código. A medição de TTL do laboratório não fixa esse prazo.

**Prova para avançar.** Para REQ-021, repetir a [auditoria](../3-step/experiments/EXP-005/README.md) no artefato final, registrar tratamento de alertas e ensaiar restauração e reversão. Executar [Config OP](../3-step/experiments/EXP-006/README.md) e os testes aplicáveis de [Basic OP](../3-step/experiments/EXP-006/basic.md) contra o serviço ativo. Registrar variantes, omissões, falhas e avisos. Manter S256 obrigatório e Basic exclusivo. Uma incompatibilidade de perfil exige esclarecer a cobertura antes de afirmar conformidade.

**Risco e reversão.** Prazo indefinido ou excedido, falha obrigatória ou risco crítico sem tratamento impedem a abertura. Após liberação explícita, começar pela Academy. Se houver regressão, suspender novas adesões, voltar ao login anterior e tratar os acessos já emitidos conforme o plano ensaiado. Repetir a verificação antes de incluir a Conf.

## 4 · Permitir a primeira aplicação externa

**Responsáveis e dependências.** Produto, Privacidade e Plataforma. Partir da operação interna validada e decidir se terceiros podem correlacionar identidades entre setores. Registrar a estratégia de `sub` e a preservação dos vínculos existentes antes de aceitar o primeiro publicador.

**Escopo e aceite.** O grupo Identity do `panel-developers` permite ao responsável identificado registrar um cliente sujeito a revisão. Conferir propriedade, retornos exatos por ambiente, isolamento entre publicadores e rotação do segredo. No ID, apresentar publicador e dados solicitados. Exigir consentimento explícito e nova aprovação para qualquer ampliação.

**Prova para avançar.** Com dois publicadores fictícios, demonstrar que um não altera o cliente do outro. Exercitar aprovação, recusa com `access_denied` e `state` na URI válida, retirada e bloqueio do cliente. Registrar eventos sanitizados e medir o acesso residual contra o limite aprovado. Aplicar REQ-007 e 019 para terceiros, mantendo os critérios anteriores.

**Risco e reversão.** Em caso de compartilhamento indevido, fechar novos registros, suspender o cliente, revogar concessões e acionar resposta a incidentes. A retirada não apaga dados já recebidos pelo terceiro. Preservar contas da He4rt e vínculos independentes dos demais produtos.

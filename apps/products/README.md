# Academy e Conf · aplicações de demonstração

Academy e Conf usam o He4rt ID para identificar a pessoa. O par `(iss, sub)` combina a origem do emissor com o identificador estável da conta. Cada produto administra suas permissões e seus dados. O [servidor Node](server.mjs) executa em dois processos. Cada processo tem seu próprio segredo, retorno HTTPS, cookie restrito ao host e [arquivo SQLite](store.mjs).

| Aplicação | Papel inicial e dados | Sessão |
| --- | --- | --- |
| Academy | Estudante, aulas concluídas e acesso à sala para instrutores | Até duas horas com consulta ao ID |
| Conf | Participante e palestras favoritas | Até duas horas com consulta ao ID |
| [Clube](clube.mjs) | Membro, atribuído pelo próprio Clube | Até 15 minutos em memória, perdida ao reiniciar o processo |

Para criar outro projeto, siga o [passo a passo do Clube](../id/README.md#criar-um-projeto-independente). Ele usa [o mesmo conector OIDC](oidc.mjs) e recebe credenciais próprias no Developers. Como cliente externo, só precisa do contrato público. Em `/me`, o Clube mostra `iss`, `sub` e o papel local `membro`. O ID não envia papéis, nome ou e-mail.

## Usar com o He4rt ID

Faça a [instalação local](../id/README.md#instalar-em-outra-máquina). Na raiz do projeto, inicie o ambiente com `./scripts/he4rt-id up`. Use uma conta de teste e dados fictícios.

1. Entre na [Academy](https://academy.he4rt.localhost:19101/). Marque uma aula e escolha **Testar como instrutor**. A sala de instrutores fica disponível somente para esse papel.
2. Abra a [Conf](https://conf.he4rt.localhost:19102/) pelo cabeçalho. Use a sessão existente, confirme o papel de participante e salve uma palestra.
3. Saia da Academy. A sessão da Conf continua ativa. Ao voltar à Academy com a mesma identidade, o papel e o progresso permanecem.
4. Nas opções de autenticação, experimente uma nova prova, a confirmação imediata, a revisão da autorização e o retorno silencioso.

A alteração do próprio papel é exclusiva desta simulação e deve ficar fora de aplicações reais. Cada produto verifica suas próprias permissões no servidor.

### Verificar o encerramento de sessões

Abra uma janela comum e outra em um perfil separado do navegador. Entre com a mesma conta nos dois produtos em cada perfil. No primeiro, acesse a [segurança da conta](https://id.he4rt.localhost:19443/app/account/security) e escolha **Encerrar sessão** no segundo perfil. Atualize as páginas dos dois produtos. O segundo perfil perde acesso e o primeiro continua conectado. Volte a entrar no segundo perfil e escolha **Sair de todos os dispositivos** no primeiro. Confira que ambos pedem login e que o progresso reaparece após a autenticação.

| Ação | Efeito na Academy e na Conf |
| --- | --- |
| Sair de um produto | Encerra somente a sessão daquele produto nesse navegador. |
| Sair da sessão atual do ID | Impede novo login silencioso pelo ID. As sessões locais já abertas continuam ativas. |
| Retirar o acesso de um aplicativo | Invalida os códigos pendentes e os tokens em UserInfo. Uma nova autorização requer consentimento. As sessões locais continuam até o encerramento ou vencimento. |
| Encerrar uma sessão remota do ID | Na próxima consulta, cada produto encerra as sessões que nasceram daquele login. Outros logins, inclusive no mesmo aparelho, permanecem independentes. |
| Sair de todos os dispositivos ou suspender a conta | A próxima consulta recusa todas as sessões internas anteriores. Reativar a conta exige novo login. |

O Clube não recebe notificações de encerramento e não consulta o estado das sessões internas. Uma sessão própria já aberta pode continuar até seu vencimento, saída local ou reinício do processo. O mesmo limite vale para um cliente externo que mantenha a própria sessão sem outro mecanismo de revogação.

## Contrato local

Para execução pelo orquestrador, `node apps/products/server.mjs` recebe as variáveis abaixo.

| Variável | Finalidade |
| --- | --- |
| PRODUCT | academy ou conf |
| ORIGIN, OTHER_ORIGIN, ISSUER | Origens HTTPS em subdomínios distintos de localhost, sem caminho ou barra final |
| PORT | Porta de ORIGIN, vinculada a 127.0.0.1 |
| CLIENT_SECRET | Segredo hexadecimal exclusivo do cliente confidencial |
| DATA_DIR | Diretório dos arquivos academy.sqlite e conf.sqlite |
| TLS_KEY, TLS_CERT, NODE_EXTRA_CA_CERTS | Arquivos locais de chave privada, certificado do servidor e raiz de confiança |

A tentativa de cinco minutos tem `state`, `nonce` e `code_verifier` próprios. O cookie de cada tentativa liga a resposta ao navegador e permite mais de uma aba. O único retorno aceito é `/callback` em `ORIGIN`. O cliente usa o escopo `openid`, fluxo de código, PKCE S256 e autenticação Basic. Valida a assinatura RS256, a audiência única, o emissor exato e o `nonce` do ID token. A resposta de UserInfo deve conter somente o mesmo `sub`. O cliente mantém o conjunto de chaves públicas por vinte segundos. Um identificador de chave desconhecido provoca nova consulta por HTTPS.

O transporte local do conector direciona a conexão para `127.0.0.1`, preservando o nome do servidor na verificação TLS. As origens e os certificados são próprios do ambiente de demonstração.

### Consulta interna de sessão

Ao trocar o código, os clientes internos recebem a referência opaca `he4rt_session`. O backend confere essa referência antes de criar a sessão local e em toda leitura ou gravação autenticada, exceto na saída local. Ele envia `sub` e `session` como formulário a `POST /session/check` do ID, com Basic e sem cookies ou cabeçalho `Origin`. O [controlador](../../src/routes/oidc.rs) restringe a consulta aos clientes internos. O [emissor](../issuer/README.md) verifica o cliente, a conta, o vínculo com a sessão de origem, a versão da conta e o vencimento.

- Com `active: true`, o produto aplica as permissões locais.
- Com `active: false`, o produto remove a sessão local e o cookie. A página inicial pede login e alterações protegidas retornam HTTP 403.
- Se a consulta de uma sessão existente falhar, o produto responde HTTP 503. Preserva a sessão, oculta dados privados e impede alterações. A próxima requisição tenta verificar novamente.

O SQLite guarda o hash do cookie e a referência central. O navegador recebe somente o cookie local do produto. Sessões antigas sem referência central exigem novo login após a atualização do banco. A conta local, o papel e as escolhas persistem.

## Testes isolados

Com Node 26 e OpenSSL 3, execute na raiz do projeto. Esta suíte dispensa o piloto, Docker, Chromium e credenciais do Developers.

```bash
npm ci --prefix apps/products --ignore-scripts
npm test --prefix apps/products
```

Espere quatro testes aprovados. Os três primeiros verificam o consumo das tentativas por navegador, a expiração e a persistência por `(iss, sub)`, além da migração de sessões antigas. O [quarto teste](products.test.mjs) inicia os dois servidores em portas efêmeras e usa um provedor controlado, certificados temporários e HTTPS com validação TLS. Ele exercita a rotação de chaves, a independência dos papéis, a indisponibilidade do ID e a recusa de sessões revogadas.

Algumas linhas `Falha na requisição` são esperadas nos testes de assinatura, audiência, `nonce`, `auth_time`, referência ausente e resposta inválida de UserInfo. Confirme o resumo final com zero falhas. Para validar o sistema completo, com o piloto em execução, use `./scripts/he4rt-id test`. A suíte de navegador cobre o [login único](../id/test/browser.mjs), o [encerramento por dispositivo](../id/test/sessions.mjs) e a [suspensão administrativa](../id/test/admin.mjs).

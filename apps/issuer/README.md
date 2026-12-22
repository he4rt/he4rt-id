# Emissor e UserInfo do He4rt ID

O [gateway Rust](src/bin/gateway/) atende HTTPS, descoberta e JWKS e encaminha as rotas de aplicação ao [Laravel](../id/README.md). Ele supervisiona o emissor e duas réplicas de UserInfo. O `issuer` emite códigos e tokens depois que a aplicação valida a sessão da conta e resolve o consentimento. O `userinfo` confirma se um token de acesso continua válido e devolve somente `sub`. O escopo único é `openid`. Papéis e permissões pertencem a cada produto.

O par `(iss, sub)` identifica uma conta. O mesmo emissor fornece o mesmo UUID público a todos os clientes para aquela conta. Isso permite correlacionar a pessoa entre aplicações. O piloto não oferece identificadores diferentes por cliente. Use apenas dados de teste e consulte a [revisão de dependências e limites de uso](DEPENDENCIES.md).

A resolução Cargo é independente do starter pelo [conflito entre SQLx e SQLite](../../docs/research/3-step/experiments/EXP-005/README.md). O protocolo usa authkestra-op e authkestra-store-sqlx 0.16.3 em PostgreSQL. O [recurso UserInfo](src/bin/userinfo.rs) valida com authkestra-resource e JWKS público.

## Verificar sem iniciar o piloto

Na raiz do repositório, use Rust 1.99, Node 26, OpenSSL 3 e Docker local com contexto em socket Unix. O primeiro teste integrado pode precisar baixar a imagem PostgreSQL fixada pelo digest. O script procura os dois binários em `target/debug` ou em `$CARGO_TARGET_DIR/debug`.

```bash
cd apps/issuer
cargo build --locked
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
node tests/flow.mjs
```

O `cargo test` cobre as credenciais Basic, o formato do retorno HTTPS e a recusa de mecanismos de autenticação simultâneos. A compilação com `cargo build` é necessária para o [teste entre processos](tests/flow.mjs). Ele gera as próprias chaves, inicia PostgreSQL descartável em loopback e serve um JWKS temporário por HTTPS. Não exige credenciais, banco ou certificados do piloto.

A execução bem-sucedida imprime oito linhas `OK`. Elas cobrem a troca concorrente do mesmo código, a identidade entre clientes e a rotação de chaves, a retirada de acesso, a suspensão com uma réplica de UserInfo parada, a atualização do registro de clientes a revogação individual em dois produtos, o consumo único de tentativas e a retirada condicional de concessões. O teste cria um esquema mínimo de contas e altera o estado por SQL. Os fluxos reais de navegador ficam nas suítes de [sessões](../id/test/sessions.mjs) e [administração](../id/test/admin.mjs).

## Interface privada

Cada linha em stdin contém um objeto JSON com campo `cmd`. Cada linha de stdout responde na mesma ordem. Um erro retorna apenas `error`. Não publique esta interface nem registre seu conteúdo. Somente o controlador confiável decide qual pessoa e qual cliente podem executar cada ação. As duas instâncias usam `ISSUER` como origem HTTPS canônica e `DATABASE_URL` para PostgreSQL. Use banco dedicado por ambiente e emissor.

Execute as [migrações da aplicação](../../database/migrations/) antes de `init`. A visão `authkestra.he4rt_active_identities` projeta somente o identificador e a versão de contas ativas de `public.users`. A visão `authkestra.he4rt_active_clients` inclui os três clientes internos registrados e os clientes externos ativos em `public.identity_clients`. UserInfo precisa de leitura nessas visões, em `authkestra.he4rt_subjects` e em `authkestra.he4rt_access`. O piloto usa o mesmo usuário PostgreSQL nos processos. Separe os privilégios antes de operar fora do ambiente local.

O [supervisor](src/bin/gateway/worker.rs) define `HE4RT_ID_REGISTRY=true` para exigir o registro de clientes e a tabela `public.identity_device_revocations` na inicialização. O emissor verifica a presença da variável, inclusive se o valor for `false`. Só a suíte isolada começa sem essa variável e sem o registro. Na presença do registro, a consulta ao estado do cliente e à revogação por sessão é obrigatória. Um cliente externo pendente ou desativado fica sem autorização, troca de código e UserInfo mesmo que a limpeza de credenciais ainda esteja pendente.

| Processo | Comando | Campos e resultado |
| --- | --- | --- |
| issuer | init | Cria tabelas do adaptador e [tabelas do ID](src/schema.sql) de forma idempotente. |
| issuer | register | client_id, secret e callback. Registrar novamente os mesmos valores preserva as concessões. Alterar segredo ou destino invalida códigos e acessos anteriores. |
| issuer | disable | client_id. Remove o cadastro e todas as concessões associadas. |
| issuer | activate | kid e pem RSA. Só o emissor recebe a chave privada. Retorna a JWK pública. |
| issuer | discovery | Retorna os metadados do perfil restrito. |
| issuer | subject | user_id. Cria ou consulta o sub estável de uma conta ativa. Com create igual a false, faz apenas a consulta e devolve sub nulo se não houver vínculo ativo. |
| issuer | authorize | user_id, identity_version, auth_time em segundos Unix e device da prova efetiva para clientes internos do piloto. data contém cliente, callback, state, nonce, scope, response_type e desafio S256. Retorna location. O Laravel resolve prompt e max_age. Com HE4RT_ID_ATTEMPTS, o campo attempt é obrigatório. |
| issuer | token | auth com o cabeçalho Basic e data com grant_type, code, redirect_uri e code_verifier. Retorna tokens de acesso e identidade. Somente academy, conf e developers recebem a referência privada he4rt_session junto dos tokens. |
| issuer | session_check | client_id interno autenticado pelo controlador, sub e session. Retorna active para a referência privada vinculada à combinação de cliente, sujeito, dispositivo e versão da conta. |
| issuer | grants | user_id. Retorna clients com os identificadores autorizados. |
| issuer | directory | user_id. Retorna grants e versions, com a geração de cada concessão. |
| issuer | revoke | Operação exclusiva da suíte isolada. O piloto usa a retirada transacional. |
| userinfo | refresh | Recarrega o JWKS HTTPS e devolve kids para o controlador verificar a propagação. |
| userinfo | verify | token. Retorna apenas sub se assinatura, perfil de acesso e permissão persistida continuarem válidos. |

O registro aceita uma URI HTTPS canônica exata, sem credenciais, fragmento ou consulta. O identificador admite letras e números ASCII, ponto, hífen e sublinhado, até 128 caracteres. Gere segredos aleatórios com pelo menos 32 bytes e codifique em hexadecimal ou Base64 URL sem padding. A entrada aceita 32 a 128 caracteres do alfabeto Base64 URL. O adaptador normaliza os componentes [Basic](https://www.rfc-editor.org/rfc/rfc6749.html#section-2.3.1) codificados antes de chamar a biblioteca. Apenas o hash Argon2 fica na tabela de clientes do emissor.

## Ciclo de vida

O [emissor](src/bin/issuer.rs) consome a tentativa vinculada à conta e ao cliente, remove a marca de retirada e grava a concessão e o código na mesma transação. O [painel](../../crates/domains/identity/src/actions/revoke_access.rs) chama a função PostgreSQL `authkestra.he4rt_withdraw` com a geração da concessão. A função serializa a retirada com a emissão pela linha do cliente. A transação também cancela tentativas, registra a retirada e grava a atividade, sem depender de uma resposta por socket. Outra transação consome o código e registra o `jti` do token de acesso. O código dura 60 segundos. O ID token e o token de acesso duram 300 segundos. O perfil não emite refresh token. Se duas trocas disputarem o mesmo código, apenas uma vence e a repetição preserva o token dessa troca.

A retirada da concessão invalida os códigos pendentes e os acessos daquela conta ao cliente. Uma nova autorização não recupera o uso de tokens antigos em UserInfo. A retirada preserva as sessões que os produtos já criaram. A referência interna `he4rt_session` dura até duas horas e independe do token de acesso. A assinatura de um ID token já entregue continua verificável após uma revogação. Um cliente que valida apenas a assinatura não recebe as mudanças de estado.

Cada recurso usa `JWKS_URL` igual à origem do ID mais `/jwks.json`. Para certificados locais, `TLS_CA` aponta ao PEM de confiança. O cache expira em 20 segundos. Antes de ativar uma chave, publique a chave pública, execute refresh em cada réplica e confirme o novo kid. Preserve as chaves públicas anteriores durante os prazos de validade e propagação. A validação do [perfil JWT de acesso](https://www.rfc-editor.org/rfc/rfc9068.html#section-4) usa RS256, at+jwt, emissor, destinatário exclusivo de UserInfo e 5 segundos de tolerância de relógio. A consulta SQL adicional exige prazo vigente no relógio do banco. A política aceita exclusivamente Bearer e recusa tokens vinculados por cnf.

## Suspensão e saída global

A [sessão autenticada](../../crates/domains/accounts/src/identity.rs) fixa a versão da conta. O emissor confere essa versão na autorização e na troca do código sob bloqueio compartilhado da conta. O PostgreSQL serializa essas operações com a suspensão. Cada chamada de UserInfo e cada consulta de sessão verificam o estado vigente no banco. Um pedido autorizado antes da confirmação da suspensão pode terminar depois dela. A próxima verificação recusa o acesso.

As [ações da conta](../../crates/domains/accounts/src/actions/) incrementam `identity_version` na saída global, suspensão, reativação, troca ou recuperação da senha e alteração do privilégio administrativo local. Isso invalida códigos, acessos e sessões internas de versões anteriores. Reativar a conta exige novo login. O `sub` permanece estável e os papéis locais permanecem no produto. Uma sessão que um cliente externo já criou exige uma estratégia própria de encerramento.

## Encerrar uma sessão remota

Nos produtos internos, `device` é o SHA-256 do identificador da sessão do ID em 64 caracteres hexadecimais minúsculos. Ele representa o login que originou a sessão do produto. Dois logins no mesmo aparelho podem ter identificadores diferentes. O emissor grava o vínculo nas tabelas privadas de códigos, acessos e sessões. Ele não entra nos tokens, no retorno de autorização nem na resposta de UserInfo. Ao atualizar o piloto, sessões e credenciais internas sem esse vínculo exigem novo login.

Somente a ação explícita de encerrar uma sessão remota grava a revogação junto com a exclusão da sessão do ID. A saída comum e a reautenticação preservam as sessões independentes dos produtos. A função `authkestra.he4rt_device_active` consulta a visão `authkestra.he4rt_revoked_devices` na autorização, troca do código, consulta da sessão e leitura de UserInfo. Conceda leitura dessa visão e execução da função aos dois processos. A próxima verificação recusa o acesso vinculado àquela sessão. As demais sessões e permissões permanecem intactas.

A revogação expira em três horas e a próxima revogação remove registros vencidos. Mantenha esse prazo acima da duração combinada de uma tentativa em andamento, um código, um token e uma sessão de produto de duas horas.

O teste não certifica conformidade OIDC. Ainda são necessários auditoria de dependências, isolamento de credenciais, definição de prazos operacionais de suspensão, proteção dos processos e revisão de correlação de sujeitos para terceiros.

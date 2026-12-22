# Emissor e UserInfo do He4rt ID

Dois processos privados em Rust, chamados pelo [controlador do ID](../id/). A autenticação da conta e a confirmação de compartilhamento ocorrem antes do pedido ao emissor. O escopo único é `openid`. Cada produto administra suas próprias sessões e permissões.

A resolução Cargo é independente do starter pelo [conflito entre SQLx e SQLite](../../docs/research/3-step/experiments/EXP-005/README.md). O protocolo usa authkestra-op e authkestra-store-sqlx 0.16.1 em PostgreSQL. O [recurso UserInfo](src/bin/userinfo.rs) valida com authkestra-resource e JWKS público.

## Compilar e verificar

A partir desta pasta, com Rust 1.99, Node 26, OpenSSL e Docker local, execute

```bash
cargo build --locked
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
node tests/flow.mjs
```

O [teste integrado](tests/flow.mjs) inicia PostgreSQL descartável em loopback e um endpoint HTTPS de chaves em porta aleatória. Usa dois emissores e dois recursos. Confere troca concorrente, persistência, nonce, auth_time, audiência, sujeito entre clientes e contas, sobreposição de chaves, número de requisições ao JWKS, retirada e nova autorização sem ressuscitar códigos e tokens. A validação da conta e da navegação pertence aos testes da aplicação. Nunca passe chaves reais à suíte.

## Interface privada

Cada linha em stdin contém um objeto JSON com campo `cmd`. Cada linha de stdout responde na mesma ordem. Um erro retorna apenas `error`. Não publique esta interface nem registre seu conteúdo. Somente o controlador confiável decide qual pessoa e qual cliente podem executar cada ação. As duas instâncias usam `ISSUER` como origem HTTPS canônica e `DATABASE_URL` para PostgreSQL. Use banco dedicado por ambiente e emissor.

Execute as migrations do Sycorax antes de `init`. A visão `authkestra.he4rt_active_identities` projeta somente o identificador e a versão de contas ativas de `public.users`. A visão `authkestra.he4rt_active_clients` inclui os três clientes internos registrados e os clientes externos ativos em `public.identity_clients`. UserInfo precisa de leitura nessas visões, em `authkestra.he4rt_subjects` e em `authkestra.he4rt_access`. O piloto usa o mesmo usuário PostgreSQL nos processos. Separe os privilégios antes de operar fora do ambiente local.

O supervisor define `HE4RT_ID_REGISTRY=true` para exigir o registro de clientes e a tabela `public.identity_device_revocations` no início do serviço. A ausência de qualquer uma impede a inicialização do piloto. Somente a bancada isolada sem essa variável e sem o registro de clientes aceita o cadastro direto no emissor. A presença do registro sempre ativa a consulta ao estado do cliente e à revogação por sessão. Ao desativar um cliente, o emissor e o UserInfo consultam a decisão persistida mesmo que a limpeza de códigos, concessões e tokens ainda esteja pendente.

| Processo | Comando | Campos e resultado |
| --- | --- | --- |
| issuer | init | Cria tabelas do adaptador e [tabelas do ID](src/schema.sql) de forma idempotente. |
| issuer | register | client_id, secret e callback. Registrar novamente os mesmos valores preserva as concessões. Alterar segredo ou destino invalida códigos e acessos anteriores. |
| issuer | disable | client_id. Remove o cadastro e todas as concessões associadas. |
| issuer | activate | kid e pem RSA. Só o emissor recebe a chave privada. Retorna a JWK pública. |
| issuer | discovery | Retorna os metadados do perfil restrito. |
| issuer | subject | user_id. Cria ou consulta o sub estável de uma conta ativa. Com create igual a false, faz apenas a consulta e devolve sub nulo se não houver vínculo ativo. |
| issuer | authorize | user_id, identity_version, auth_time em segundos Unix e device da prova efetiva para clientes internos do piloto. data contém cliente, callback, state, nonce, scope, response_type e desafio S256. Retorna location. A ponte resolve prompt e max_age e os remove antes de chamar o processo. |
| issuer | token | auth com o cabeçalho Basic e data com grant_type, code, redirect_uri e code_verifier. Retorna tokens de acesso e identidade. Somente academy, conf e developers recebem a referência privada he4rt_session junto dos tokens. |
| issuer | session_check | client_id interno autenticado pelo controlador, sub e session. Retorna active para a referência privada vinculada à combinação de cliente, sujeito, dispositivo e versão da conta. |
| issuer | grants | user_id. Retorna clients com os identificadores autorizados. |
| issuer | revoke | user_id e client_id. Invalida os códigos e acessos dessa combinação. |
| userinfo | refresh | Recarrega o JWKS HTTPS e devolve kids para o controlador verificar a propagação. |
| userinfo | verify | token. Retorna apenas sub se assinatura, perfil de acesso e permissão persistida continuarem válidos. |

O registro aceita uma URI HTTPS canônica exata, sem credenciais, fragmento ou consulta. O identificador admite letras e números ASCII, ponto, hífen e sublinhado, até 128 caracteres. Gere segredos aleatórios com pelo menos 32 bytes e codifique em hexadecimal ou Base64 URL sem padding. A entrada aceita 32 a 128 caracteres do alfabeto Base64 URL. O adaptador normaliza os componentes [Basic](https://www.rfc-editor.org/rfc/rfc6749.html#section-2.3.1) codificados antes de chamar a biblioteca. Apenas o hash Argon2 fica na tabela de clientes do emissor.

## Ciclo de vida

O [emissor](src/bin/issuer.rs) grava a concessão e o código na mesma transação. Outra transação consome o código e registra o jti do access token. O código dura 60 segundos. Tokens duram 300 segundos. O sujeito público é um UUID aleatório estável por conta. A retirada da concessão apaga os identificadores de acesso associados e impede futuras consultas de UserInfo com esses tokens, inclusive após nova autorização. Um código reapresentado é recusado. A repetição por si só preserva o token da troca vencedora. A retirada não encerra sessões locais já abertas nos produtos.

Cada recurso usa `JWKS_URL` igual à origem do ID mais `/jwks.json`. Para certificados locais, `TLS_CA` aponta ao PEM de confiança. O cache expira em 20 segundos. Antes de ativar uma chave, publique a chave pública, execute refresh em cada réplica e confirme o novo kid. Preserve as chaves públicas anteriores durante os prazos de validade e propagação. A validação do [perfil JWT de acesso](https://www.rfc-editor.org/rfc/rfc9068.html#section-4) usa RS256, at+jwt, emissor, destinatário exclusivo de UserInfo e 5 segundos de tolerância de relógio. A consulta SQL adicional exige prazo vigente no relógio do banco. A política aceita exclusivamente Bearer e recusa tokens vinculados por cnf.

## Suspensão e saída global

A prova de login fixa a versão da conta. O emissor confere essa versão na autorização e na troca do código sob bloqueio compartilhado da conta. O PostgreSQL serializa essas operações com a suspensão. Cada chamada de UserInfo e cada consulta de sessão verificam o estado vigente no banco. Não há cache de conta ativa. Um pedido autorizado antes da confirmação da suspensão pode terminar depois dela. Uma conta suspensa perde o acesso na próxima verificação. A saída global e a suspensão incrementam a versão, de modo que reativar a conta exige novo login. Códigos e tokens antigos sem versão também deixam de valer.

O teste integrado desliga uma réplica de UserInfo, suspende a conta e verifica a recusa na sobrevivente. Repete a consulta após restaurar a segunda instância. Verifica ainda o isolamento de outra conta e a recusa de códigos, tokens e referências de sessão após a reativação. Um cliente externo que já criou sessão própria precisa de uma estratégia de encerramento independente.

## Encerrar uma sessão remota

Nos produtos internos, `device` é o SHA-256 da sessão do ID em 64 caracteres hexadecimais minúsculos. Fica nas tabelas privadas de códigos, acessos e sessões. Não entra nos tokens, no retorno de autorização nem na resposta de UserInfo. Ao atualizar o piloto, sessões e credenciais internas sem esse vínculo exigem novo login.

Somente a ação explícita de encerrar uma sessão remota grava a revogação junto com a exclusão da sessão do ID. A saída comum e a reautenticação preservam as sessões independentes dos produtos. A função `authkestra.he4rt_device_active` consulta a visão `authkestra.he4rt_revoked_devices` na autorização, troca do código, consulta da sessão e leitura de UserInfo. Conceda leitura dessa visão e execução da função aos dois processos. A próxima verificação recusa o acesso vinculado àquela sessão. As demais sessões e permissões permanecem intactas.

A revogação expira em três horas e a próxima revogação remove registros vencidos. Mantenha esse prazo acima da duração combinada de uma tentativa em andamento, um código, um token e uma sessão de produto de duas horas.

O teste não certifica conformidade OIDC. Ainda são necessários auditoria de dependências, isolamento de credenciais, definição de prazos operacionais de suspensão, proteção dos processos e revisão de correlação de sujeitos para terceiros.

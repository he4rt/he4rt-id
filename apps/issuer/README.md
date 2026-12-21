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

Cada linha em stdin contém um objeto JSON com campo `cmd`. Cada linha de stdout responde na mesma ordem. Um erro retorna apenas `error`. Não publique esta interface nem registre seu conteúdo. Somente o controlador confiável decide qual pessoa e qual cliente podem executar cada ação. As duas instâncias usam `ISSUER` como origem HTTPS canônica e `DATABASE_URL` para PostgreSQL. Use banco dedicado por ambiente e emissor. UserInfo precisa apenas de leitura em `authkestra.he4rt_access`. Separar privilégios antes de operar fora do ambiente local.

| Processo | Comando | Campos e resultado |
| --- | --- | --- |
| issuer | init | Cria tabelas do adaptador e [tabelas do ID](src/schema.sql) de forma idempotente. |
| issuer | register | client_id, secret e callback. Registrar novamente os mesmos valores preserva as concessões. Alterar segredo ou destino invalida códigos e acessos anteriores. |
| issuer | disable | client_id. Remove o cadastro e todas as concessões associadas. |
| issuer | activate | kid e pem RSA. Só o emissor recebe a chave privada. Retorna a JWK pública. |
| issuer | discovery | Retorna os metadados do perfil restrito. |
| issuer | authorize | user_id e auth_time em segundos Unix da prova efetiva, data com cliente, callback, state, nonce, scope, response_type e desafio S256. Retorna location. A ponte resolve prompt e max_age e os remove antes de chamar o processo. |
| issuer | token | auth com o cabeçalho Basic e data com grant_type, code, redirect_uri e code_verifier. Retorna tokens de acesso e identidade. |
| issuer | grants | user_id. Retorna clients com os identificadores autorizados. |
| issuer | revoke | user_id e client_id. Invalida os códigos e acessos dessa combinação. |
| userinfo | refresh | Recarrega o JWKS HTTPS e devolve kids para o controlador verificar a propagação. |
| userinfo | verify | token. Retorna apenas sub se assinatura, perfil de acesso e permissão persistida continuarem válidos. |

O registro aceita uma URI HTTPS canônica exata, sem credenciais, fragmento ou consulta. O identificador admite letras e números ASCII, ponto, hífen e sublinhado, até 128 caracteres. Gere segredos aleatórios com pelo menos 32 bytes e codifique em hexadecimal ou Base64 URL sem padding. A entrada aceita 32 a 128 caracteres do alfabeto Base64 URL. O adaptador normaliza os componentes [Basic](https://www.rfc-editor.org/rfc/rfc6749.html#section-2.3.1) codificados antes de chamar a biblioteca. Apenas o hash Argon2 fica na tabela de clientes do emissor.

## Ciclo de vida

O [emissor](src/bin/issuer.rs) grava a concessão e o código na mesma transação. Outra transação consome o código e registra o jti do access token. O código dura 60 segundos. Tokens duram 300 segundos. O sujeito público é um UUID aleatório estável por conta. A retirada da concessão apaga os identificadores de acesso associados e impede futuras consultas de UserInfo com esses tokens, inclusive após nova autorização. Um código reapresentado é recusado. A repetição por si só preserva o token da troca vencedora. A retirada não encerra sessões locais já abertas nos produtos.

Cada recurso usa `JWKS_URL` igual à origem do ID mais `/jwks.json`. Para certificados locais, `TLS_CA` aponta ao PEM de confiança. O cache expira em 20 segundos. Antes de ativar uma chave, publique a chave pública, execute refresh em cada réplica e confirme o novo kid. Preserve as chaves públicas anteriores durante os prazos de validade e propagação. A validação do [perfil JWT de acesso](https://www.rfc-editor.org/rfc/rfc9068.html#section-4) usa RS256, at+jwt, emissor, destinatário exclusivo de UserInfo e 5 segundos de tolerância de relógio. A consulta SQL adicional exige prazo vigente no relógio do banco. A política aceita exclusivamente Bearer e recusa tokens vinculados por cnf.

O teste não certifica conformidade OIDC. Ainda são necessários auditoria de dependências, isolamento de credenciais, política de suspensão, proteção operacional dos processos e revisão de correlação de sujeitos para terceiros.

# Deploy

O He4rt ID vai para produção como um binário estático e uma pasta de assets. O build acontece na sua máquina. O servidor não compila nada e não precisa de Rust, Node ou Docker.

```sh
./scripts/deploy.sh            # build, envio, migração, teste, ativação e release
./scripts/deploy.sh rollback   # volta ao release anterior
```

O script usa o servidor do Laravel Forge que já hospeda o [starter](https://starter.danielhe4rt.dev). Antes do primeiro deploy, siga a [preparação](#preparar-o-primeiro-deploy).

```text
  Navegador ──HTTPS──► Cloudflare ──HTTPS──► nginx ──► 127.0.0.1:8008  current/server
                                              │
                                              └─ /build/* e arquivos de current/public
  daemon da fila   current/server queue:work        e-mails e tarefas
  cron             current/server schedule:run      a cada minuto
```

## Escolha o domínio antes de tudo

O `APP_URL` é o emissor OpenID Connect. Cada aplicação conectada grava esse endereço junto da identidade da pessoa. **Trocar o domínio depois quebra o vínculo das contas em todas as aplicações.** As chaves de acesso (passkeys) também param de funcionar, porque pertencem ao domínio.

Os exemplos usam `id.example.com`. Troque pelo domínio real. O ID precisa do domínio inteiro e não funciona em um subcaminho.

## Preparar o primeiro deploy

### 1. Na sua máquina

- Rust com o alvo estático: `rustup target add x86_64-unknown-linux-musl`
- [`cargo-zigbuild`](https://github.com/rust-cross/cargo-zigbuild) e `zig`. Com `uv`, use `uv tool install cargo-zigbuild --with ziglang`
- Node.js e npm
- Acesso SSH a `forge@deploy.example.com`
- `gh` autenticado neste repositório

Acrescente ao `.env` local:

```dotenv
DEPLOY_DOMAIN=id.example.com
DEPLOY_DAEMONS=1111111,2222222
FORGE_API_KEY=<token da API do Forge>
```

`DEPLOY_DAEMONS` recebe os IDs dos dois daemons criados na etapa 5. Para outro servidor, defina também `DEPLOY_HOST`, `DEPLOY_PATH`, `FORGE_ORG` e `FORGE_SERVER`.

### 2. Site, DNS e certificado

1. Crie o site no Forge com o domínio escolhido, sem repositório.
2. Aponte o registro A do domínio para `deploy.example.com`.
3. Emita o certificado Let's Encrypt pelo Forge. Se a zona da Cloudflare usa SSL **strict**, o certificado precisa existir antes de ligar o proxy.

### 3. Pastas e `.env` do servidor

```sh
ssh forge@deploy.example.com
mkdir -p /home/forge/id.example.com/storage/{app,backups,logs}
cd /home/forge/id.example.com
echo "APP_KEY=base64:$(openssl rand -base64 32)" > .env && chmod 600 .env
```

Se o Forge criou uma pasta `current`, apague essa pasta. O deploy usa `current` como link e falha se encontrar um diretório.

Complete o `.env` abaixo da `APP_KEY`:

```dotenv
APP_NAME="He4rt ID"
APP_ENV=production
APP_LOCALE=pt_BR
APP_FALLBACK_LOCALE=en
APP_DEBUG=false
APP_URL=https://id.example.com
SERVER_PORT=8008
HE4RT_ID=true

LOG_CHANNEL=stderr
LOG_LEVEL=info

DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc&journal_mode=wal

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
CACHE_STORE=database
QUEUE_CONNECTION=database
FEATURE_STORE=database

MAIL_MAILER=better-mail
MAIL_FROM_ADDRESS=id@example.com
MAIL_FROM_NAME="He4rt ID"
RESEND_API_KEY=
RESEND_WEBHOOK_SECRET=
INERTIA_SSR=false
```

**Guarde a `APP_KEY` em um gerenciador de senhas.** Ela cifra a chave que assina os logins e os autenticadores de todas as contas. Sem ela, o backup do banco não recupera nenhum dos dois. Não reutilize a chave de outro ambiente.

As portas 8001 a 8007 já têm dono nesse servidor. O script testa cada release na porta seguinte à `SERVER_PORT`, então deixe 8009 livre.

#### Banco de dados

SQLite atende um único servidor e dispensa outro serviço. Para usar PostgreSQL, crie um banco vazio e troque as duas linhas. O binário traz os dois drivers.

```dotenv
DB_CONNECTION=postgres
DATABASE_URL=postgres://usuario:senha@127.0.0.1/he4rt_id
```

Escolha antes de abrir o cadastro. Não há migração automática de um banco para o outro.

#### E-mail

A recuperação de senha depende do e-mail. Use um remetente de um domínio verificado na Resend e uma chave com acesso total, porque o worker consulta o conteúdo das mensagens. Cadastre o webhook `https://id.example.com/webhooks/resend` com os eventos `email.*` e salve o segredo em `RESEND_WEBHOOK_SECRET`.

### 4. nginx

Na configuração do site no Forge, mantenha as linhas do Forge e use estes blocos no lugar dos blocos de PHP:

```nginx
root /home/forge/id.example.com/current/public;

location /build/ {
    try_files $uri =404;
    expires 1y;
}

location / {
    try_files $uri @he4rt_id;
}

location @he4rt_id {
    proxy_pass http://127.0.0.1:8008;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Connection "";
}
```

A aplicação confia somente no proxy em `127.0.0.1`. O limite de tentativas usa o IP da pessoa, então o nginx precisa recuperar esse IP da Cloudflare. O servidor atual já faz isso em `/etc/nginx/conf.d/cloudflare.conf`.

Não crie regra de cache na Cloudflare para esse domínio. As páginas respondem `no-store`, e o `/jwks.json` define o próprio prazo de 20 segundos.

### 5. Daemons e agendador

Crie no Forge, com o usuário `forge` e o diretório `/home/forge/id.example.com/current`:

| Tipo | Comando |
| --- | --- |
| Daemon web | `/home/forge/id.example.com/current/server` |
| Daemon da fila | `/home/forge/id.example.com/current/server queue:work` |
| Cron, a cada minuto | `cd /home/forge/id.example.com/current && ./server schedule:run` |

Os daemons falham até o primeiro release existir. O script inicia os dois no fim do deploy. Copie os IDs para `DEPLOY_DAEMONS`.

### 6. Backup

Para SQLite, crie um cron por hora. Ele mantém as últimas 24 cópias.

```sh
sqlite3 /home/forge/id.example.com/storage/app/database.sqlite ".backup /home/forge/id.example.com/storage/backups/database-$(date +\%H).sqlite"
```

Para PostgreSQL, agende um `pg_dump`. Copie os backups para fora do servidor.

## Publicar

O script exige uma árvore limpa e um commit já enviado para o `origin`.

```sh
./scripts/deploy.sh
```

1. Confere o `.env` do servidor. Ele para antes do build se faltar `HE4RT_ID=true`, `APP_KEY`, `SERVER_PORT` ou se o `APP_URL` for diferente do domínio.
2. Compila o binário e os assets e envia o pacote para `releases/<versão>`.
3. Aplica as migrações e testa o release em uma porta separada. O teste cobre a página inicial, o HTTPS dos redirecionamentos, a descoberta OpenID Connect e a chave de assinatura.
4. Troca o link `current`, reinicia os daemons e volta ao release anterior se `/up` não responder.
5. Publica o pacote como GitHub Release e mantém os cinco releases mais recentes no servidor.

A versão combina o `Cargo.toml` e o commit, como `v0.1.0+5d59efc`. Para publicar o mesmo commit de novo, crie outro commit.

## Depois do primeiro deploy

1. Confira o emissor. O campo `issuer` deve ser exatamente o domínio, com HTTPS.

   ```sh
   curl -fsS https://id.example.com/.well-known/openid-configuration
   curl -fsS https://id.example.com/jwks.json
   ```

2. Crie sua conta em `/register` e configure o autenticador ou a chave de acesso. **O segundo fator é obrigatório em produção.**
3. Conceda o acesso de administrador no servidor. Entre de novo e abra `/admin/identity`.

   ```sh
   ssh forge@deploy.example.com "cd /home/forge/id.example.com/current && ./server identity:admin voce@example.com"
   ```

4. Peça uma recuperação de senha e confirme que o e-mail chegou. Isso testa a fila e a Resend juntas.
5. Entre na `/academy` e depois na `/conf`. A segunda não deve pedir senha.

Em produção, a Academy esconde o botão **Testar como instrutor** e recusa a troca de papel. Todos entram como estudantes. Para liberar a sala de instrutores, abra **Admin → Contas** e escolha **Tornar instrutor**.

## Rollback

```sh
./scripts/deploy.sh rollback
```

O rollback troca o binário e os assets. **As migrações continuam aplicadas.** Se o release anterior não funcionar com o banco novo, pare os dois daemons, restaure um backup e inicie os daemons de novo.

## Operação

Depois de mudar o `.env`, reinicie os dois daemons. Veja os registros com `forge daemon:logs <ID>`.

**Girar a chave de assinatura.** Abra **Admin → Chaves** e escolha **Trocar chave**. A chave anterior continua publicada por 15 minutos, tempo maior que a validade dos tokens.

**Trocar a `APP_KEY`.** Copie a chave atual para `APP_PREVIOUS_KEYS`, defina a nova em `APP_KEY` e reinicie os daemons. Mantenha a antiga na lista, porque os autenticadores já cadastrados continuam cifrados com ela.

**Recuperar uma conta sem segundo fator.** A pessoa entra com a senha, escolhe **Usar um código de recuperação** e troca o método perdido em **Segurança**. O Admin não remove o segundo fator de ninguém. Quem perder o método e todos os códigos fica sem acesso, então oriente as pessoas a guardar os códigos fora do celular.

## Atualizar uma instalação do starter ou do piloto

As migrações novas preservam as contas. Elas desativam cadastros de aplicação que ficaram incompletos. O segredo das aplicações antigas não é copiado do piloto, então o titular precisa gerar outro em `/app/developers`.

Os identificadores (`sub`), as chaves e o progresso da Academy e da Conf do piloto também não são copiados. O emissor cria identificadores novos no primeiro login.

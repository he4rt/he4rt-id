# Deploy

A aplicação roda em produção em [starter.danielhe4rt.dev](https://starter.danielhe4rt.dev), num servidor do Laravel Forge. O build acontece na sua máquina: um binário estático (musl) e os assets do Vite vão para o servidor num tarball. O servidor não compila nada e não depende da versão da glibc dele.

```sh
./scripts/deploy.sh            # build, envio, migração, smoke test, ativação e release
./scripts/deploy.sh rollback   # volta ao release anterior
```

O script exige uma árvore limpa e um `HEAD` já enviado para o `origin`. Ele recusa uma versão que já tem GitHub Release. O [deploy manual](#deploy-manual) descreve os mesmos passos, um a um.

## Visão geral

```text
  Máquina local                              ancient-guacamole (Forge)
  ─────────────                              ─────────────────────────
  cargo zigbuild (musl) ─┐
  npm run build ─────────┼─► dist/<versão>.tar.gz ──scp──► releases/<versão>/
                         │                                    │
                         │                     migrate + smoke test em :8007
                         │                                    │ ✓
                         │                     current ──► releases/<versão>
                         │                                    │
                         │                     reinicia os daemons web e queue
                         │                                    │ /up responde?
                         │                          ✓ fica    ✗ volta ao release anterior
                         ▼
  gh release create <versão> (repositório privado)
```

```text
  Browser ──HTTPS──► Cloudflare (proxy, SSL strict)
                          │ HTTPS, certificado Let's Encrypt da origem
                          ▼
                     nginx starter.danielhe4rt.dev
                     ├─ /build/*  → current/public, cache de 1 ano
                     ├─ arquivo em current/public → serve direto
                     └─ resto → 127.0.0.1:8006 (binário)
```

## Infra

| Peça | Valor |
| --- | --- |
| Organização do Forge | `3pontos` |
| Servidor | `ancient-guacamole` (ID 1297868), `forge@deploy.example.com` |
| Site | `starter.danielhe4rt.dev` (ID 3560678) |
| Certificado | Let's Encrypt (ID 4056257), renovado pelo Forge |
| DNS | Registro A `starter` na zona `danielhe4rt.dev` da Cloudflare, com proxy |
| Porta da aplicação | 8006 |
| Porta do smoke test | 8007 |
| Daemon web | ID 1315463, `current/server` |
| Daemon da fila | ID 1315464, `current/server queue:work` |
| Scheduler | Cron ID 2260705, `./server schedule:run` a cada minuto |
| Backup do SQLite | Cron ID 2260707, a cada hora, em `storage/backups/database-HH.sqlite` |

As portas 8001 a 8005 pertencem a outros sites do mesmo servidor.

A zona da Cloudflare usa SSL **strict**. Um subdomínio novo precisa de certificado válido na origem antes de receber tráfego.

## Pastas no servidor

```text
/home/forge/starter.danielhe4rt.dev/
├─ .env                  produção, compartilhado entre releases
├─ storage/              compartilhado entre releases
│  ├─ app/database.sqlite
│  ├─ backups/
│  └─ logs/
├─ releases/<versão>/
│  ├─ server             binário musl
│  ├─ public/            assets do Vite
│  ├─ resources/views/   overrides de views do framework
│  ├─ .env    → ../../.env
│  └─ storage → ../../storage
└─ current → releases/<versão>
```

As views dos painéis ficam dentro do binário (`laravel::embed!`). Só `resources/views/vendor` vai no tarball.

`current` precisa ser um symlink. O deploy troca o link com `mv -T`, e isso falha se `current` for uma pasta.

## Pré-requisitos locais

- Rust com o target musl: `rustup target add x86_64-unknown-linux-musl`
- [`cargo-zigbuild`](https://github.com/rust-cross/cargo-zigbuild) e `zig`
- Node.js e npm, iguais aos do desenvolvimento
- Acesso SSH a `forge@deploy.example.com`
- `gh` autenticado no repositório
- `FORGE_API_KEY` no `.env` local, para reiniciar os daemons pela API do Forge

## Build

```sh
cargo zigbuild --release --locked --target x86_64-unknown-linux-musl -p server
npm ci
npm run build
```

O binário sai em `target/x86_64-unknown-linux-musl/release/laravel-rust-starter`. Ele é estático (`file` mostra `statically linked`) e tem cerca de 43 MB.

O nome da versão é `v<versão do Cargo.toml>+<commit curto>`, por exemplo `v0.1.0+5d59efc`. Cada commit gera uma versão. Para publicar de novo o mesmo commit, crie outro commit.

## Deploy manual

Use estes passos quando o script falhar no meio e você precisar continuar à mão. Faça o deploy de uma árvore limpa e já enviada para o `origin`.

1. Monte o tarball.

   ```sh
   version="v$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)+$(git rev-parse --short HEAD)"
   stage="dist/$version"
   rm -rf "$stage" && mkdir -p "$stage/resources"
   cp target/x86_64-unknown-linux-musl/release/laravel-rust-starter "$stage/server"
   cp -r public "$stage/public" && rm -f "$stage/public/hot"
   cp -r resources/views "$stage/resources/views"
   tar -C dist -czf "dist/$version.tar.gz" "$version"
   ```

2. Envie e extraia no servidor.

   ```sh
   app=/home/forge/starter.danielhe4rt.dev
   scp "dist/$version.tar.gz" "forge@deploy.example.com:$app/releases/"
   ssh forge@deploy.example.com "cd $app/releases && tar -xzf $version.tar.gz && rm $version.tar.gz \
     && cd $version && ln -s ../../.env .env && ln -s ../../storage storage \
     && ./server migrate --force --no-interaction"
   ```

3. Teste o release na porta 8007, antes de trocar o `current`.

   ```sh
   ssh forge@deploy.example.com "cd $app/releases/$version && (SERVER_PORT=8007 ./server & pid=\$!; sleep 3; \
     curl -fsS -o /dev/null -w '%{http_code}\n' -H 'Host: starter.danielhe4rt.dev' http://127.0.0.1:8007/; kill \$pid)"
   ```

   Continue somente se a resposta for `200`.

4. Ative o release e reinicie os daemons.

   ```sh
   ssh forge@deploy.example.com "ln -sfn releases/$version $app/current.next && mv -T $app/current.next $app/current"
   forge daemon:restart 1315463
   forge daemon:restart 1315464
   ```

   O Forge recusa `restart` em um daemon no estado `Fatal`. Nesse caso, envie a ação `start` para `background-processes/<id>/actions` na API do Forge. O script faz isso sozinho.

5. Confira a saúde da aplicação.

   ```sh
   curl -fsS https://starter.danielhe4rt.dev/up
   ```

O scheduler roda a partir de `current`, então ele não precisa reiniciar.

## Rollback

Aponte `current` para o release anterior e reinicie os daemons.

```sh
ssh forge@deploy.example.com "cd $app/releases && ls -1t"
ssh forge@deploy.example.com "ln -sfn releases/<anterior> $app/current.next && mv -T $app/current.next $app/current"
forge daemon:restart 1315463
forge daemon:restart 1315464
```

As migrações só andam para frente. Um rollback não desfaz migrações. Se um release aplicou uma migração incompatível com o anterior, restaure um backup de `storage/backups/` com o daemon web parado.

## Ambiente de produção

O `.env` fica em `/home/forge/starter.danielhe4rt.dev/.env`, com permissão `600`. Edite o arquivo pelo SSH ou com `forge env:pull` e `forge env:push`. Depois de mudar o `.env`, reinicie os daemons.

| Variável | Valor |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://starter.danielhe4rt.dev` |
| `SERVER_PORT` | `8006` |
| `DATABASE_URL` | `sqlite://storage/app/database.sqlite?mode=rwc&journal_mode=wal` |
| `QUEUE_CONNECTION` | `database` |
| `MAIL_MAILER` | `better-mail`, que registra cada envio antes de chamar a Resend |
| `MAIL_FROM_ADDRESS` | `starter@danielhe4rt.dev` |
| `RESEND_API_KEY` | Chave `starter.danielhe4rt.dev production`, com acesso total |
| `RESEND_WEBHOOK_SECRET` | Segredo do webhook da Resend |

A `APP_KEY` de produção é diferente da local. Não copie a chave entre ambientes.

## E-mail (Resend)

| Peça | Valor |
| --- | --- |
| Domínio | `danielhe4rt.dev`, região `sa-east-1`, só envio |
| DNS | `resend._domainkey` (DKIM), `send` (MX e SPF), `rsend` (CNAME) e `links` (CNAME de rastreamento), todos sem proxy na Cloudflare |
| Rastreamento | Abertura e clique ligados, com links em `links.danielhe4rt.dev` |
| Webhook | `https://starter.danielhe4rt.dev/webhooks/resend`, com todos os eventos `email.*` |
| API key | Acesso total. O job `better_mail.sync_message` lê o conteúdo e os anexos, e uma chave só de envio não permite isso |

O caminho de um envio:

```text
  app ──queue──► worker ──better-mail──► Resend ──► destinatário
                    │ accepted                │
                    ▼                         │ webhook assinado
              mail_messages ◄── sent, delivered, opened, clicked, bounced…
```

O remetente precisa ser do domínio verificado, como `@danielhe4rt.dev`. Um subdomínio como `@starter.danielhe4rt.dev` não serve. Na Resend, o rastreamento só fica ligado quando o domínio tem um `tracking_subdomain`.

O webhook é da conta inteira da Resend. Ele também recebe eventos de outros domínios da mesma conta, e o arquivo do admin os registra.

Para testar sem atingir uma caixa real, use `delivered@resend.dev`, `bounced@resend.dev` ou `complained@resend.dev`.

Depois de mudar `RESEND_*` ou `MAIL_*` no `.env`, reinicie os dois daemons. O worker da fila envia os e-mails e só lê o `.env` quando inicia.

## Logs

```sh
forge daemon:logs 1315463    # web
forge daemon:logs 1315464    # fila
forge nginx:logs
```

Selecione antes o servidor com `forge server:switch ancient-guacamole`.

## Proxies

A aplicação confia em `127.0.0.1` (`trust_proxies` em `src/app.rs`). Sem isso, ela gera URLs com `http://` atrás do nginx. O `/etc/nginx/conf.d/cloudflare.conf` do Forge restaura o IP real do cliente a partir das faixas da Cloudflare, então `request.ip()` devolve o IP do visitante. O smoke test do script falha se um redirect sair com `http://`.

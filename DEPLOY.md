# Deploy do He4rt ID

O He4rt ID roda em [id.heartdevs.com](https://id.heartdevs.com) no [servidor solitary-purple](https://forge.laravel.com/3pontos/servers/1306442). O build acontece na máquina de quem publica. O Forge gerencia nginx, TLS, Supervisor e os agendamentos.

| Objetivo | Comando na raiz do repositório |
| --- | --- |
| Conferir a instalação atual sem ativar pacotes | `./scripts/deploy.sh check` |
| Compilar, enviar, ativar e publicar a release | `./scripts/deploy.sh` |
| Enviar para ativação manual no Forge | `./scripts/deploy.sh stage` |
| Publicar no GitHub o pacote já ativado | `./scripts/deploy.sh publish` |
| Voltar à versão anterior | `./scripts/deploy.sh rollback` |

## Configurar o destino

Na raiz do projeto, defina `DEPLOY_HOST` no `.env` local com o endereço SSH do servidor ou um alias do seu `~/.ssh/config`. Por exemplo, se o alias `he4rt-producao` já define o usuário `forge`, use a configuração abaixo.

```dotenv
DEPLOY_HOST=he4rt-producao
```

O script lê apenas `DEPLOY_HOST` do arquivo. Um valor informado no terminal tem prioridade, como em `DEPLOY_HOST=he4rt-producao ./scripts/deploy.sh check`. Sem destino, o script para antes de se conectar. Mantenha o endereço real fora do Git e deixe o campo vazio no `.env.example`.

## Publicar pelo Forge

1. Use um checkout limpo do commit enviado para `origin/main`. Confira o [CI](https://github.com/he4rt/he4rt-id/actions).
2. Execute `./scripts/deploy.sh stage`. Aguarde a mensagem `Staged v… on solitary-purple`. Mantenha o checkout e a pasta `dist/` até concluir a publicação.
3. Em **3Pontos → Recipes**, abra [He4rt ID | Deploy id.heartdevs.com (solitary-purple)](https://forge.laravel.com/3pontos/recipes/346572). Escolha **Run** e selecione somente **solitary-purple**. A receita usa o usuário `forge`.
4. Confira o log da execução. A última linha deve mostrar `He4rt ID OK`, a versão enviada, `web, queue, OIDC, JWKS`.
5. Na mesma máquina e no mesmo commit, execute `./scripts/deploy.sh publish`. O comando confere a versão ativa e o SHA-256 antes de anexar o pacote e seu checksum à [release privada](https://github.com/he4rt/he4rt-id/releases).

**Sem pacote em `pending/`, executar a receita só verifica a versão ativa.** Se houver um pacote, **Run** inicia a migração e a ativação. Para consultar a saúde sem consumir um pacote, use `./scripts/deploy.sh check`.

Para fazer tudo pelo terminal, execute apenas `./scripts/deploy.sh`. Ele envia a [mesma receita](scripts/forge-recipe.sh) por SSH e publica a release. O botão **Deploy** do site e `forge deploy` usam o fluxo de repositório do Forge. Este site recebe o binário pronto por SSH.

### Requisitos locais

- Rust 1.99 ou superior, `cargo-zigbuild`, Zig e o alvo `rustup target add x86_64-unknown-linux-musl`.
- Node.js e npm nas versões do [guia de desenvolvimento](docs/desenvolvimento.md#iniciar), Bash, Git, tar, `sha256sum` e `cmp`.
- Chave SSH autorizada para o usuário `forge`. O script usa `BatchMode=yes`.
- GitHub CLI (`gh`) autenticada com acesso a `he4rt/he4rt-id` e permissão para publicar releases.

O [script local](scripts/deploy.sh) usa SSH e Supervisor. Ele dispensa `FORGE_API_KEY` e o servidor dispensa credenciais do GitHub. Os IDs dos processos ficam na receita do Forge.

### O que a receita faz

1. Confere o servidor, o usuário, o ambiente de produção, o emissor, o SQLite e as permissões de `.env`. Um bloqueio em `storage/deploy.lock` impede duas ativações simultâneas.
2. Valida o SHA-256 do pacote em `pending/`. O envio por SSH só torna a pasta visível depois da transferência completa.
3. Extrai o binário estático `he4rt-id` para Linux x86_64 musl, `public/`, `resources/views/` e `lang/`. Vincula o `.env` e o `storage/` persistentes.
4. Faz um backup do SQLite, executa `PRAGMA quick_check` na cópia e aplica `./server migrate --force --no-interaction` no banco de produção.
5. Inicia a nova versão em `127.0.0.1:8009`. Confere `/up`, a home, o redirecionamento de `/admin` para o login HTTPS, a descoberta OpenID Connect e a chave pública.
6. Troca o link `current` de forma atômica. Reinicia web e fila, confere os binários dos dois processos e testa a porta 8008. Pode haver uma breve interrupção durante o reinício.
7. Guarda a versão anterior em `previous` e mantém até cinco versões em `releases/`.

A versão combina o número do `Cargo.toml` com o commit, por exemplo `v0.1.0+409403b`. Cada versão é única. Se só a publicação no GitHub falhar, repita `./scripts/deploy.sh publish`.

## Conferir a produção

```sh
./scripts/deploy.sh check
curl -fsS https://id.heartdevs.com/up
curl -fsS https://id.heartdevs.com/.well-known/openid-configuration | jq .issuer
curl -fsS https://id.heartdevs.com/jwks.json | jq '.keys[].kid'
```

O primeiro comando consulta o servidor diretamente. Os outros passam pela Cloudflare. O emissor deve ser exatamente `https://id.heartdevs.com`, sem barra final. **Mantenha esse endereço estável.** As aplicações identificam a pessoa pelo par `(iss, sub)`, e as passkeys dependem do domínio.

Para validar o fluxo completo com uma conta de teste, entre em uma aplicação ativa e confira o retorno após autorizar o acesso. Confira também a entrega de um e-mail de recuperação na caixa de teste.

## Falhas e rollback

- **Falha no checksum ou no teste da nova versão.** A versão ativa permanece em `current`. Confira o log da receita e `storage/logs/deploy-smoke.log`. Após corrigir a causa, repita **Run** se o pacote for válido e ainda não existir em `releases/`.
- **Fila ou web falhou após a troca.** A receita tenta restaurar o link e reiniciar os dois processos da versão anterior. Confira `./scripts/deploy.sh check`. Preserve os logs e o backup antes de outra tentativa.
- **Pacote pendente incorreto.** Confirme o conteúdo de `pending/version` e aguarde o término de qualquer execução. Para cancelar o pacote, mova a pasta inteira para fora de `pending/` sob o mesmo bloqueio. Gere uma versão nova se já existir uma pasta com esse nome em `releases/`.
- **Problema funcional após a ativação.** Execute `./scripts/deploy.sh rollback`. O comando exige `previous` e nenhuma entrega pendente. O primeiro deploy pela receita estabelece esse link. A versão sem isolamento dos webhooks da Resend ficou fora dos destinos de rollback.

```sh
# No servidor, somente para cancelar um pacote pendente já identificado
cd /home/forge/id.heartdevs.com
cat pending/version
flock -n storage/deploy.lock mv -T pending "storage/cancelled-$(date -u +%Y%m%dT%H%M%SZ)"
```

**O rollback mantém as migrações aplicadas.** Mesmo um teste em 8009 usa o banco de produção. Se a versão anterior for incompatível, interrompa as escritas e a fila antes de restaurar o banco. Preserve o estado atual e avalie os dados criados desde a cópia.

## Infraestrutura

| Recurso | Configuração |
| --- | --- |
| Organização, servidor e site no Forge | `3pontos`, `solitary-purple` (1306442), `id.heartdevs.com` (3566537) |
| Site | Static HTML sem repositório, raiz pública `/home/forge/id.heartdevs.com/current/public` |
| Receita | [346572](https://forge.laravel.com/3pontos/recipes/346572), usuário `forge` |
| DNS e TLS | Cloudflare, registro A com proxy para o endereço de origem do servidor, Full (strict), Let's Encrypt no Forge |
| Web | Daemon 1326524, `/home/forge/id.heartdevs.com/current/server` |
| Fila | Daemon 1326525, `/home/forge/id.heartdevs.com/current/server queue:work` |
| Agendador | Cron 2265218, `cd /home/forge/id.heartdevs.com/current && ./server schedule:run` a cada minuto |
| Backup | Cron 2265219, uma cópia do SQLite por hora, 24 posições no próprio servidor |

O pacote inclui o link relativo `server → he4rt-id` para manter os comandos do Forge compatíveis com as versões anteriores. Os dois daemons usam `/home/forge/id.heartdevs.com/current` como diretório de trabalho. O servidor precisa de Bash, tar, curl, jq, SQLite, `flock`, utilitários GNU e permissão para consultar e reiniciar esses processos com `sudo -n supervisorctl`.

```text
/home/forge/id.heartdevs.com/
├── .env                         # persistente, modo 600
├── current -> releases/<versão>
├── previous -> releases/<versão anterior>
├── pending/                     # existe enquanto houver um pacote para ativar
├── releases/<versão>/
│   ├── server
│   ├── public/build/
│   ├── resources/views/
│   ├── lang/                    # versões com traduções
│   ├── .env -> ../../.env
│   └── storage -> ../../storage
└── storage/
    ├── app/database.sqlite
    ├── backups/
    └── logs/
```

### Configuração da aplicação

O arquivo do servidor fica em `/home/forge/id.heartdevs.com/.env`. O exemplo abaixo é uma referência para reconstrução. Preserve as chaves existentes ao atualizar. As versões com traduções usam `APP_LOCALE` e `APP_FALLBACK_LOCALE`.

```dotenv
APP_NAME="He4rt ID"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://id.heartdevs.com
APP_LOCALE=pt_BR
APP_FALLBACK_LOCALE=en
SERVER_HOST=127.0.0.1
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
BCRYPT_ROUNDS=12
MAIL_MAILER=better-mail
MAIL_FROM_ADDRESS=contato@id.heartdevs.com
MAIL_FROM_NAME="He4rt ID"
INERTIA_SSR=false
```

Adicione `APP_KEY`, `RESEND_API_KEY` e `RESEND_WEBHOOK_SECRET` apenas no servidor. Guarde uma cópia protegida da `APP_KEY` fora dele. Ela cifra a chave de assinatura e os autenticadores. Para rotacioná-la, preserve a chave anterior em `APP_PREVIOUS_KEYS` enquanto houver dados cifrados com ela.

A Resend usa o domínio verificado `id.heartdevs.com` em São Paulo. A fila consulta mensagens com uma chave de acesso total. O webhook `https://id.heartdevs.com/webhooks/resend` recebe eventos de envio da conta. O He4rt ID valida a assinatura e arquiva apenas entregas que ele próprio registrou.

### nginx e Cloudflare

O Forge define o `root` no bloco do domínio. Preserve os includes e as configurações de TLS. O arquivo do site contém os blocos abaixo.

```nginx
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
    proxy_set_header Host $server_name;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Connection "";
}
```

O nginx recupera o IP do visitante em `/etc/nginx/conf.d/cloudflare.conf`. A aplicação confia no proxy local. Preserve `no-store` nas páginas e os 20 segundos de cache definidos pelo emissor em `/jwks.json`.

### Backups e manutenção

O cron do Forge executa o comando abaixo. O caractere `%` exige escape no crontab.

```sh
umask 077 && cd /home/forge/id.heartdevs.com/storage && sqlite3 app/database.sqlite ".backup backups/database-$(date +\%H).sqlite"
```

A receita mantém também `storage/backups/pre-deploy.sqlite`, substituído antes de cada nova tentativa de migração. **As cópias são locais.** A restauração após perda do servidor exige uma cópia externa do banco e acesso às chaves.

Após alterar o `.env`, reinicie **ambos** os daemons. Confira a organização e o servidor ativos antes de usar a CLI.

```sh
forge org:current
forge server:current
forge daemon:list
forge daemon:logs 1326524
forge daemon:logs 1326525
```

Para conceder acesso a uma conta cadastrada, substitua o e-mail no comando abaixo. Use `--remove` para retirar o acesso. A alteração encerra as sessões da conta. Entre novamente com o segundo fator e abra [Admin → Identidade](https://id.heartdevs.com/admin/identity).

```sh
ssh he4rt-producao 'cd /home/forge/id.heartdevs.com/current && ./server identity:admin pessoa@example.com'
```

Em **Admin → Chaves**, a troca da chave de assinatura mantém a anterior publicada por 15 minutos. Essa rotação é independente da `APP_KEY`.

Para recuperar a conta sem o autenticador, entre com a senha, escolha **Usar um código de recuperação** e cadastre outro método em **Segurança**. O administrador não remove o segundo fator de outra conta.

### Reconstruir o servidor

1. Crie o site estático no Forge com a raiz pública indicada acima. Configure o nginx, aponte o DNS e valide o certificado na origem antes de ativar o proxy.
2. Restaure o `.env` com permissão `600` e o `storage/` com permissão `700` como usuário `forge`. Confira o banco restaurado com `sqlite3 -readonly storage/app/database.sqlite 'PRAGMA quick_check'`.
3. Escolha uma release compatível com o banco. Baixe o pacote e o checksum do GitHub na máquina local. Transfira os dois para o servidor e execute `sha256sum -c v0.1.0+409403b.sha256` na pasta do pacote, substituindo a versão pela escolhida.
4. Extraia a versão em `releases/`. Dentro de `releases/<versão>/`, crie os links com `ln -s ../../.env .env` e `ln -s ../../storage storage`. Aponte `current` para essa versão antes de iniciar os daemons.
5. Recrie os daemons e os agendamentos. Atualize `DEPLOY_HOST` no `.env` local e os IDs na receita, sincronize a receita e confira a instalação com `./scripts/deploy.sh check`. A receita pressupõe uma instalação ativa com banco, chaves e processos existentes.

### Manter a receita sincronizada

A fonte da receita é [scripts/forge-recipe.sh](scripts/forge-recipe.sh). Depois de alterar esse arquivo, copie o conteúdo para a receita 346572 em **Recipes → Edit**. Antes de executar **Run** para conferir a alteração, verifique se `pending/` está ausente. O Forge mantém o histórico de execuções na própria receita.

# He4rt ID local

Teste o login único entre Academy e Conf e conecte um terceiro projeto pelo Developers. Cada aplicação recebe a identidade da pessoa e decide suas próprias permissões.

**Use dados fictícios e uma senha exclusiva de teste.** Este ambiente não oferece recuperação de conta. Todos os servidores escutam em `127.0.0.1`. Rode o ID, o navegador e o projeto de exemplo na mesma máquina Linux.

[Instalar](#instalar-em-outra-máquina) · [Testar SSO](#testar-o-login-único) · [Criar o Clube](#criar-um-projeto-independente) · [Adaptar o conector](#adaptar-o-conector-ao-seu-projeto) · [Operar](#operar-o-ambiente) · [Diagnosticar](#resolver-problemas)

## Instalar em outra máquina

### Levar o código

Se você já tem a branch `research/he4rt-id` com `scripts/he4rt-id` e `apps/products/clube.mjs`, use a raiz dessa cópia. Caso a branch esteja apenas na máquina de origem, gere um arquivo com a versão commitada.

```bash
git archive --format=tar.gz --prefix=he4rt-id/ -o ../he4rt-id.tar.gz research/he4rt-id
```

Transfira o arquivo para uma pasta vazia na outra máquina. O pacote contém o código versionado, sem histórico Git. Você começa sem contas e com credenciais e chaves novas. Não copie o `.env`, o diretório de estado, a chave privada do mkcert ou o volume Docker.

```bash
tar -xzf he4rt-id.tar.gz
cd he4rt-id
test -x scripts/he4rt-id && test -f apps/products/clube.mjs
```

### Preparar o Linux

O caminho abaixo foi testado com Rust 1.99 e Node.js 26. Use Bash, uma sessão systemd de usuário e Docker local acessível pelo seu usuário via socket Unix. A primeira compilação baixa dependências e uma imagem PostgreSQL 17. Reserve alguns GB livres.

- **Compilação** — Rust com Cargo, compilador C/C++, Make, CMake, Perl, pkg-config, OpenSSL, rsync, Node e npm.
- **HTTPS** — [mkcert](https://github.com/FiloSottile/mkcert#installation) e as ferramentas NSS da distribuição. Em Debian e Ubuntu, o pacote NSS se chama `libnss3-tools`.
- **Testes** — curl e Chromium. Se o executável estiver em outro caminho, defina `CHROMIUM_PATH` antes de rodar a suíte.

Confira os pré-requisitos no terminal que vai iniciar o ID.

```bash
rustc --version
cargo --version
node --version
npm --version
command -v cc c++ make cmake perl pkg-config openssl rsync mkcert curl
systemctl --user show-environment >/dev/null
docker context inspect --format '{{.Endpoints.docker.Host}}'
docker info >/dev/null
```

O endereço do Docker deve começar com `unix://`. Em uma máquina de desenvolvimento onde você pode instalar uma autoridade certificadora local, execute o comando abaixo uma vez. Ele altera a confiança local de certificados. Reinicie o navegador em seguida.

```bash
mkcert -install
```

### Subir com o mesmo modo de teste

Se você usa um diretório personalizado, exporte `HE4RT_HOME` em todos os terminais antes de começar. Use a raiz do repositório para os comandos `./scripts/he4rt-id`. O script prepara o banco, compila os binários e as páginas, aplica as migrações e registra os três clientes internos. Não é necessário rodar `npm run setup` nem configurar o banco do starter.

```bash
./scripts/he4rt-id 2fa off
./scripts/he4rt-id up
./scripts/he4rt-id status
```

Confira `"passwordOnly": true` e as quatro URLs abaixo. **Uma instalação nova exige 2FA por padrão.** O primeiro comando reproduz o ambiente de testes atual com e-mail e senha. Para exigir o autenticador novamente, execute `./scripts/he4rt-id 2fa on`.

| Aplicação | Onde abrir | O que testar |
| --- | --- | --- |
| He4rt ID | [id.he4rt.localhost:19443](https://id.he4rt.localhost:19443/) | Criar a conta e controlar acessos |
| Academy | [academy.he4rt.localhost:19101](https://academy.he4rt.localhost:19101/) | Marcar uma aula e testar o papel de instrutor |
| Conf | [conf.he4rt.localhost:19102](https://conf.he4rt.localhost:19102/) | Entrar como participante e marcar uma palestra |
| Developers | [developers.he4rt.localhost:19103](https://developers.he4rt.localhost:19103/) | Cadastrar clientes e gerenciar credenciais |

Verifique se o emissor responde por HTTPS. O JSON deve conter `"issuer":"https://id.he4rt.localhost:19443"`.

```bash
curl -fsS --cacert "${HE4RT_HOME:-$HOME/.local/state/he4rt-id}/ca.pem" \
  https://id.he4rt.localhost:19443/.well-known/openid-configuration
```

## Testar o login único

1. Na [Academy](https://academy.he4rt.localhost:19101/), escolha **Entrar com He4rt ID → Criar conta**. Use um endereço como `aluna@example.test`. O retorno abre a Academy sem pedir uma equipe. Se o segundo fator estiver ativo, escolha **Configurar autenticador** e confirme o código TOTP.
2. Clique em **Testar como instrutor** e abra a sala. Esse botão existe somente na demonstração.
3. No mesmo perfil de navegador, abra a [Conf](https://conf.he4rt.localhost:19102/) e clique em **Entrar com He4rt ID**. O login único (SSO) dispensa outra senha. Seu papel na Conf continua sendo **Participante**. Se a tela de login já estava aberta em outra aba, recarregue essa aba.
4. Saia da Academy. A Conf continua aberta. Entre na Academy novamente e confira se seu progresso foi mantido.
5. Na [central](https://id.he4rt.localhost:19443/app), retire o acesso da Academy. Saia da Academy e entre de novo. Agora o ID pede autorização. Sair do ID impede novo SSO silencioso e preserva as sessões já abertas nos produtos.

Para repetir as jornadas automaticamente, execute `./scripts/he4rt-id test`. A suíte cria contas sintéticas, gira a chave local e cadastra, aprova e desativa um cliente de teste.

## Criar um projeto independente

O exemplo **Clube** roda fora do repositório. O **projeto** é o servidor que você vai iniciar. O **cliente** é o cadastro dele no Developers. O **conector** é o código do backend que conversa com o ID via OpenID Connect (OIDC).

### 1. Criar a pasta e o certificado

Abra um segundo terminal na raiz do repositório. Use uma pasta nova para o Clube. Os comandos copiam o [servidor de exemplo](../products/clube.mjs) e o [conector](../products/oidc.mjs). Depois da cópia, o projeto usa apenas suas próprias dependências.

```bash
export HE4RT_HOME="${HE4RT_HOME:-$HOME/.local/state/he4rt-id}"
export PATH="$HE4RT_HOME/bin:$PATH"
(
  set -e
  umask 077
  mkdir "$HOME/clube"
  cp apps/products/{clube,oidc}.mjs "$HOME/clube/"
  cd "$HOME/clube"
  printf '%s\n' node_modules/ '*.key' '*.pem' '.env*' > .gitignore
  npm init -y
  npm install --ignore-scripts --save-exact openid-client@6.9.1 jose@6.3.1 undici@8.14.1
  mkcert -key-file clube.key -cert-file clube.pem clube.localhost
)
```

O certificado do Clube pertence ao servidor do Clube. O arquivo `ca.pem` permite que o Node valide o certificado do ID.

### 2. Cadastrar o cliente no Developers

Abra o [Developers](https://developers.he4rt.localhost:19103/), entre com a conta de teste e preencha **Nova aplicação**.

| Campo | Valor exato |
| --- | --- |
| Nome da aplicação | `Clube` |
| URL de retorno HTTPS | `https://clube.localhost:19990/callback` |

Clique em **Cadastrar aplicação**. Guarde o **Client ID** e o **Client secret** em um gerenciador de senhas antes de sair da página. O segredo aparece apenas nessa resposta. O status inicial é **Em revisão**.

A URL de retorno, também chamada de callback, recebe o código temporário após o login. Cada cadastro aceita uma única URL HTTPS canônica, em host próprio, sem credenciais, consulta ou fragmento. A porta e a barra final fazem diferença.

### 3. Aprovar o cliente

No primeiro terminal, na raiz do ID, liste os cadastros pendentes. O operador deve conferir `owner`, `name` e `callback` e verificar o controle do domínio antes de aprovar. A demonstração deixa essa verificação a cargo do operador.

```bash
./scripts/he4rt-id pending
(
  read -r -p 'Client ID do Clube: ' CLIENT_ID
  ./scripts/he4rt-id approve "$CLIENT_ID"
)
```

Espere `"approved": true`. Recarregue o Developers e confirme **Ativa**. Essa aprovação permite que o Clube peça login. Cada pessoa ainda decide se concede acesso à própria identidade.

### 4. Iniciar e testar o Clube

Volte ao segundo terminal, na pasta do Clube. Cole os valores quando o Bash pedir. A leitura do segredo é silenciosa. Ao parar o servidor, o Bash descarta as variáveis lidas dentro dos parênteses.

```bash
(
  cd "$HOME/clube" || exit 1
  read -r -p 'Client ID: ' CLIENT_ID
  read -r -s -p 'Client secret: ' CLIENT_SECRET
  printf '\n'
  export CLIENT_ID CLIENT_SECRET
  export NODE_EXTRA_CA_CERTS="${HE4RT_HOME:-$HOME/.local/state/he4rt-id}/ca.pem"
  node clube.mjs
)
```

1. Abra [clube.localhost:19990](https://clube.localhost:19990/). Antes do login, [`/me`](https://clube.localhost:19990/me) devolve HTTP 401 com `login_required`.
2. Selecione **Entrar com He4rt ID** e recuse o acesso. O Clube continua sem sessão. Tente de novo e selecione **Permitir acesso**.
3. Abra **Ver identidade**. Espere HTTP 200 com uma resposta como a seguinte.

```json
{
  "iss": "https://id.he4rt.localhost:19443",
  "sub": "20ce83b3-43eb-424e-9d2e-52a0e413be3f",
  "role": "membro"
}
```

O ID forneceu `iss` e `sub`. O próprio Clube atribuiu `membro`. Ao escolher **Sair do Clube** e entrar novamente, você deve receber o mesmo `sub`. O exemplo guarda sessões por 15 minutos em memória. `Ctrl+C` encerra o processo e descarta as sessões.

Para mudar a porta do exemplo, cadastre `https://clube.localhost:19992/callback` e substitua a última linha de execução por `CLUBE_PORT=19992 node clube.mjs`.

## Adaptar o conector ao seu projeto

Crie um **cliente web com backend** por aplicação e ambiente. Por exemplo, para um fórum em `https://forum.localhost:19992`, cadastre `https://forum.localhost:19992/callback`. Configure o certificado desse host e repita a aprovação. O cadastro no Developers não cria o domínio, o projeto ou as rotas.

Em um backend Node existente, copie apenas [`oidc.mjs`](../products/oidc.mjs) e instale as três dependências do exemplo. Carregue a CA e as credenciais do **fórum** ao iniciar o Node. Inicialize o conector uma vez no servidor.

```js
import { discover } from './oidc.mjs';

const conector = await discover({
    issuer: 'https://id.he4rt.localhost:19443',
    origin: 'https://forum.localhost:19992',
    product: process.env.CLIENT_ID,
    secret: process.env.CLIENT_SECRET,
});
```

O conector acrescenta `/callback` a `origin`. Use `conector.start('standard', state, nonce, verifier)` para obter a URL de autorização. No retorno, `conector.exchange(url, tentativa)` recebe a URL completa como objeto `URL` e a tentativa recuperada no servidor. A resposta validada contém `{ iss, sub }`. Veja a [implementação das rotas](../products/clube.mjs).

| Configuração | Valor do piloto |
| --- | --- |
| Emissor (`issuer`) | `https://id.he4rt.localhost:19443` |
| Descoberta | [`/.well-known/openid-configuration`](https://id.he4rt.localhost:19443/.well-known/openid-configuration) |
| Fluxo | Authorization Code, `response_type=code`, `scope=openid` |
| Proteção do código | PKCE com `S256` |
| Autenticação do backend | `client_secret_basic` em `/token` |
| Assinatura e chaves | `RS256` e `/jwks.json` |
| Identidade | `GET /userinfo` com Bearer devolve apenas `sub` |

Para integrar em outra linguagem, use uma biblioteca OIDC que suporte esse perfil. Implemente as rotas a seguir no backend.

| Rota do projeto | Responsabilidade |
| --- | --- |
| `GET /login` | Crie `state`, `nonce` e um verificador PKCE aleatórios por tentativa. Vincule a tentativa ao navegador com cookie seguro. Guarde o verificador no servidor e envie apenas o desafio S256 a `/authorize`. |
| `GET /callback` | Confira `state` e o cookie, consuma a tentativa uma vez e trate a recusa. Troque o código com o mesmo retorno, as credenciais e o verificador PKCE. |
| Ainda no callback | Valide assinatura, emissor, audiência, validade e `nonce` do ID token. Exija o mesmo `sub` no UserInfo. Vincule a conta local por `(iss, sub)` e crie uma sessão própria. |
| `GET /me` | Leia a sessão local e consulte as permissões do seu projeto. Mantenha tokens e o segredo no backend. |
| `POST /logout` | Valide a origem do pedido e encerre apenas a sessão local. |

O piloto usa um identificador público estável por conta. Clientes podem correlacionar o mesmo `sub`. Nome, e-mail, equipes e permissões ficam fora da resposta. Veja [identificadores no OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability) e [proteção do fluxo de código](https://www.rfc-editor.org/rfc/rfc9700.html#section-2.1).

- Para exigir nova autenticação, use `prompt=login` ou `max_age=0` e verifique `auth_time`. Para rever a autorização, use `prompt=consent`. Com `prompt=none`, trate `login_required` e `consent_required` oferecendo login interativo.
- Para persistir o vínculo em banco, consulte [as tabelas e transações dos produtos](../products/store.mjs) e [as rotas completas](../products/server.mjs). O exemplo Clube é temporário.
- O [transporte do conector](../products/oidc.mjs) resolve o ID em `127.0.0.1`. O roteiro supõe processos na mesma máquina. Dentro de um contêiner, esse endereço aponta para o próprio contêiner.
- Este perfil não oferece refresh token, registro dinâmico de clientes por API ou cliente público para SPA. O Developers cadastra aplicações que usam o ID. Login social por Google ou GitHub seria outra integração.

## Operar o ambiente

Execute na raiz do ID com o mesmo usuário que iniciou o serviço.

| Comando | Quando usar |
| --- | --- |
| `./scripts/he4rt-id status` | Conferir origens, modo de autenticação e identificador da chave ativa. |
| `./scripts/he4rt-id logs` | Consultar registros da unidade local. Mantenha os registros privados. |
| `./scripts/he4rt-id down` | Parar a unidade e o PostgreSQL sem remover os dados. Pare o Clube separadamente. |
| `./scripts/he4rt-id start` | Retomar a última compilação, inclusive após reiniciar a máquina. |
| `./scripts/he4rt-id down && ./scripts/he4rt-id up` | Recompilar esta cópia. Com a unidade ativa, `up` apenas mostra o estado. |
| `./scripts/he4rt-id 2fa off` ou `2fa on` | Alternar o segundo fator. Reinicia a unidade ativa e conserva os autenticadores cadastrados. |
| `./scripts/he4rt-id rotate` | Publicar uma nova chave do emissor e atualizar as duas réplicas de UserInfo antes da ativação. |

A opção de senha persiste em `local-password-only` no diretório privado de estado. O processo dedicado define `HE4RT_ID_LOCAL_PASSWORD_ONLY`. A exceção depende do modo de identidade e do ambiente Laravel local ou de testes. O starter padrão mantém sua política.

**Trocar segredo** no Developers gera outra credencial, cancela códigos e concessões anteriores e exige reiniciar o projeto com o novo segredo. **Desativar** bloqueia o cliente. A URL continua reservada no registro. Para um novo cadastro, use outra URL. **Retirar acesso** na central afeta apenas a concessão pessoal.

## Resolver problemas

| Sintoma | Como conferir e corrigir |
| --- | --- |
| `systemctl --user` não conecta ou Docker está indisponível | Abra uma sessão Linux do próprio usuário. Confira o serviço do Docker e o contexto local. Evite iniciar o script com `sudo`. |
| Porta ocupada | Confira `19440`, `19443`, `19101`, `19102` e `19103`. O Clube usa `19990`. Apenas um conjunto pode ocupar essas portas por vez. |
| Domínio local não resolve | Associe os quatro hosts da tabela inicial e `clube.localhost` a `127.0.0.1` no resolvedor local. Preserve os nomes HTTPS nas URLs. |
| Certificado recusado após o primeiro `up` | Sem mkcert configurado, o script gera um certificado temporário. Pare o ID, configure o mkcert e mova somente `tls.key`, `tls.pem` e `ca.pem` do diretório de estado para uma pasta privada. Execute `start` e reabra o navegador. |
| O navegador funciona, mas o Clube recusa o certificado | Confira o caminho de `NODE_EXTRA_CA_CERTS` antes de iniciar o Node. Use a CA pública do ID. Mantenha a validação TLS ativa. |
| `invalid_request` antes do login | Confira se a aplicação está **Ativa** e compare a URL exata, incluindo porta, caminho e barra final. Use o Client ID gerado no Developers. |
| Falha ao validar o login ou tentativa inválida | Confira o segredo, a hora da máquina e os cookies. Reinicie o fluxo pela aplicação. Uma tentativa expira em cinco minutos e o código em 60 segundos. |
| O teste não encontra o Chromium | Execute `CHROMIUM_PATH=/caminho/do/chromium ./scripts/he4rt-id test` com o caminho do executável instalado. |

## Arquitetura e dados

```mermaid
flowchart LR
    A[Academy] -->|OIDC| ID[He4rt ID]
    C[Conf] -->|OIDC| ID
    D[Developers] -->|OIDC| ID
    D --> R[(Registro local)]
    ID --> R
    ID -->|Prova de sessão| S[Sycorax e autenticação]
    ID -->|IPC| OP[Emissor Rust]
    ID -->|Bearer| U[UserInfo x2]
    U -->|JWKS por HTTPS| ID
    S --> P[(PostgreSQL)]
    OP --> P
    U --> P
```

O [supervisor](main.mjs) executa ID e Developers em Node. O [starter](../../crates/panels/panel-app/) usa `HE4RT_ID=true` somente no processo dedicado. O [emissor](../issuer/README.md) integra Authkestra em workspace Rust separado. [Academy e Conf](../products/README.md) são processos Node independentes com SQLite e cookies próprios.

- O estado privado fica em `~/.local/state/he4rt-id` ou no diretório dedicado informado em `HE4RT_HOME`. Mantenha o mesmo caminho entre comandos. Ele determina o nome da unidade e do volume PostgreSQL. Proteja esse diretório e o volume como um conjunto. A chave de assinatura local fica em arquivo, sem KMS. Não publique esses dados.
- A tentativa dura cinco minutos. O código vale 60 segundos e os tokens valem cinco minutos. A rotação conserva chaves públicas anteriores por 15 minutos. O UserInfo usa cache de 20 segundos e consulta a concessão persistida a cada chamada.
- O console mantém sessões em memória por 15 minutos. Os produtos mantêm sessões locais por duas horas. O console pode exigir novo SSO após reinício. O ID guarda eventos recentes com limpeza de registros acima de 30 dias na próxima gravação.

## Verificação e limites

```bash
./scripts/he4rt-id test
cargo test --workspace --locked
(cd apps/issuer && cargo test --locked && node tests/flow.mjs)
```

O [relatório do EXP-008](../../docs/research/3-step/experiments/EXP-008/README.md) distingue a demonstração local das condições para operar com pessoas reais. Antes de qualquer abertura, tratar os [alertas transitivos](../issuer/DEPENDENCIES.md), revisar isolamento, recuperação de conta, abuso, custódia das chaves, correlação entre clientes e suspensão de sessões, ensaiar restauração e executar a suíte de conformidade aplicável.

# He4rt ID local

Teste o login único entre Academy e Conf e conecte um terceiro projeto pelo Developers. Cada aplicação recebe a identidade da pessoa e decide suas próprias permissões.

**Use dados fictícios e uma senha exclusiva de teste.** A recuperação de senha entrega a mensagem em uma caixa privada no disco desta máquina. Todos os servidores escutam em `127.0.0.1`. Rode o ID, o navegador e o projeto de exemplo na mesma máquina Linux.

[Instalar](#instalar-em-outra-máquina) · [Testar SSO](#testar-o-login-único) · [Minha conta](#minha-conta) · [He4rt Admin](#he4rt-admin) · [Criar o Clube](#criar-um-projeto-independente) · [Adaptar o conector](#adaptar-o-conector-ao-seu-projeto) · [Operar](#operar-o-ambiente) · [Diagnosticar](#resolver-problemas)

## Instalar em outra máquina

### Levar o código

Com acesso ao repositório privado, clone a branch principal e entre na raiz do projeto.

```bash
git clone git@github.com:he4rt/he4rt-id.git
cd he4rt-id
```

Para transportar apenas os arquivos versionados, execute na máquina de origem.

```bash
git archive --format=tar.gz --prefix=he4rt-id/ -o ../he4rt-id.tar.gz HEAD
```

Transfira o arquivo para uma pasta vazia na outra máquina. O pacote contém o código versionado, sem histórico Git. Você começa sem contas e com credenciais e chaves novas. Não copie o `.env`, o diretório de estado, a chave privada do mkcert ou o volume Docker.

```bash
tar -xzf he4rt-id.tar.gz
cd he4rt-id
test -x scripts/he4rt-id && test -f apps/products/clube.mjs
```

### Preparar o Linux

O caminho abaixo foi testado com Rust 1.99 e Node.js 26. Use Bash, uma sessão systemd de usuário e Docker local acessível pelo seu usuário via socket Unix. A primeira compilação baixa dependências e uma imagem PostgreSQL 17. Reserve alguns GB livres.

- **Compilação** — Rust com Cargo, compilador C/C++, Make, CMake, Perl, pkg-config, OpenSSL com headers de desenvolvimento, xxd, rsync, Node e npm. A importação de um registro anterior e o teste de migração usam o comando sqlite3 com suporte a JSON e unixepoch().
- **HTTPS** — [mkcert](https://github.com/FiloSottile/mkcert#installation) e as ferramentas NSS da distribuição. Em Debian e Ubuntu, o pacote NSS se chama `libnss3-tools`.
- **Testes** — curl e Chromium. Se o executável estiver em outro caminho, defina `CHROMIUM_PATH` antes de rodar a suíte.

Confira os pré-requisitos no terminal que vai iniciar o ID.

```bash
rustc --version
cargo --version
node --version
npm --version
command -v cc c++ make cmake perl pkg-config openssl xxd rsync mkcert curl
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
| Developers | [developers.he4rt.localhost:19103](https://developers.he4rt.localhost:19103/) | Entrar por SSO e abrir o [console Rust](https://id.he4rt.localhost:19443/app/developers) |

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

Para repetir as jornadas automaticamente, execute `./scripts/he4rt-id test`. A suíte cria contas e clientes sintéticos, altera permissões de teste, gera mensagens de recuperação e gira a chave local. Os registros permanecem no piloto. Rode uma suíte por vez para respeitar o limite de cadastros.

## Minha conta

Em [Minha conta](https://id.he4rt.localhost:19443/app), abra um produto, confira os últimos oito eventos de acesso e retire permissões pessoais. Com duas ou mais conexões, busque pelo nome ou domínio. Confira o domínio indicado antes de confirmar a retirada. [Meu perfil](https://id.he4rt.localhost:19443/app/account/profile) permite escolher um avatar e alterar o nome ou o e-mail. A edição de nome e e-mail exige a senha atual. A identidade OIDC permanece a mesma após a troca de e-mail.

Abra [Segurança](https://id.he4rt.localhost:19443/app/account/security) em dois perfis de navegador com a mesma conta. Confira os efeitos na próxima requisição autenticada.

| Ação | Resultado |
| --- | --- |
| Sair de um produto | Encerra a sessão daquele produto. |
| Sair do ID | Impede novo SSO silencioso nesse navegador. As sessões de produto já abertas continuam até expirar ou sofrer revogação global. |
| Encerrar outra sessão em Segurança | Encerra a sessão selecionada e os acessos da Academy e da Conf vinculados àquele login. A lista identifica cada sessão do ID. Um aparelho pode aparecer mais de uma vez. |
| Sair de todos | Invalida as sessões do ID, Academy e Conf, inclusive a atual. Os papéis locais continuam salvos. |
| Alterar a senha em Segurança | Mantém só a sessão atual no ID e invalida os acessos anteriores nos produtos internos. |
| Retirar acesso em Minha conta | Revoga a concessão do cliente e exige nova autorização. O produto controla suas sessões já abertas. |

Uma aplicação externa pode manter uma sessão própria mesmo depois de suspensão, saída global ou recuperação de senha. O exemplo [Clube](#criar-um-projeto-independente) mostra esse limite. Consulte o [contrato das sessões internas](../products/README.md) para Academy e Conf.

### Recuperar a senha

1. Saia do ID e abra [Esqueci minha senha](https://id.he4rt.localhost:19443/forgot-password). Informe o endereço da conta de teste.
2. No mesmo usuário Linux que iniciou o serviço, localize a mensagem recente no diretório abaixo. Confira o destinatário em `to` e abra o link de redefinição em `html` no navegador desse perfil. Trate o link como senha. A pasta usa permissão `0700` e os arquivos `0600`. Não envie esses arquivos para o Git, suporte ou logs.

```bash
ls -lt "${HE4RT_HOME:-$HOME/.local/state/he4rt-id}/mail"
```

3. Salve uma nova senha e entre de novo. O link é de uso único e as sessões anteriores são invalidadas. A caixa local dispensa SMTP. Não há entrega ao endereço externo nem recuperação de um autenticador perdido.

## He4rt Admin

Crie duas contas de teste. Use uma como operadora e a outra como publicadora. Na raiz do repositório, substitua o endereço pelo da conta operadora **já cadastrada**. O privilégio exige concessão explícita.

```bash
./scripts/he4rt-id admin operadora@example.test
```

Entre de novo e abra o [He4rt Admin](https://id.he4rt.localhost:19443/admin/identity). Uma conta comum autenticada recebe HTTP 403. O privilégio vale para a administração do ID. O Developers limita a edição e a troca de segredo ao titular da aplicação.

| Aba | Roteiro de verificação |
| --- | --- |
| Contas | Busque uma conta comum por nome, e-mail ou ID. Suspenda com Academy e Conf abertas. Recarregue as duas. Reative a conta e entre de novo. A reativação não restaura sessões antigas. |
| Aplicações | Confira titular, projeto, ambiente e callback. Verifique o controle do domínio antes de aprovar. Também é possível recusar um pedido ou desativar um cliente ativo. |
| Acessos | Confira logins OIDC, consentimentos, recusas e retiradas. Essa visão cobre o uso das aplicações. Não contabiliza cada erro de senha. |
| Auditoria | Confira operação, responsável, alvo e horário. Promoção, remoção de privilégio, aprovação e rotação por terminal aparecem como **Console local**. |
| Chaves | Confira o identificador ativo, as chaves públicas e as réplicas. Depois de girar a chave, confira o novo `kid` e o anterior no [JWKS](https://id.he4rt.localhost:19443/jwks.json). |

Para revisar uma solicitação, abra o indicador **Em análise** e busque pelo projeto, Client ID ou domínio. A aprovação remove o item da fila. Selecione **Ativas** com a mesma busca para encontrá-lo de novo. Use **Ver auditoria** no próprio cadastro para conferir a decisão. O indicador **Suspensas** abre a lista de contas que precisam de atenção.

Para remover o privilégio, use `./scripts/he4rt-id unadmin operadora@example.test`. Tanto conceder quanto remover o acesso invalida as sessões anteriores. Os comandos de operação exigem acesso ao socket privado do usuário Linux que iniciou o piloto. Proteja essa conta local.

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
| Projeto (opcional) | `Clube` |
| Ambiente | **Teste** |
| URL de retorno HTTPS | `https://clube.localhost:19990/callback` |

Clique em **Cadastrar aplicação**. Guarde o **Client ID** e o **Client secret** em um gerenciador de senhas antes de sair da página. O segredo aparece apenas nessa resposta. O status inicial é **Em revisão**.

A URL de retorno, também chamada de callback, recebe o código temporário após o login. Cada cadastro aceita uma única URL HTTPS canônica, em host próprio, sem credenciais, consulta ou fragmento. A porta e a barra final fazem diferença.

O projeto agrupa até um cliente de **Teste** (`sandbox`) e um de **Produção** (`production`) por titular. Use callbacks distintos para separar os ambientes. Cada cliente tem ID, segredo, aprovação e histórico próprios. As duas opções usam o mesmo emissor local. O rótulo Produção não publica nada fora da máquina. O piloto aceita até 20 cadastros por titular, incluindo os desativados.

### 3. Aprovar o cliente

No [He4rt Admin](#he4rt-admin), entre em **Aplicações**, localize o Client ID e aprove o pedido. Se preferir usar o terminal, na raiz do ID, liste os cadastros pendentes. O operador deve conferir `owner`, `name` e `callback` e verificar o controle do domínio antes de aprovar. A demonstração deixa essa verificação a cargo do operador.

```bash
./scripts/he4rt-id pending
(
  read -r -p 'Client ID do Clube: ' CLIENT_ID
  ./scripts/he4rt-id approve "$CLIENT_ID"
)
```

Pelo terminal, espere `"approved": true`. Recarregue o Developers e confirme **Ativa**. Essa aprovação permite que o Clube peça login. Cada pessoa ainda decide se concede acesso à própria identidade.

Em **Minhas aplicações**, abra **Configuração do cliente** e cole o retorno configurado no backend em **Conferir URL de retorno**. A comparação ocorre no navegador. Use a URL de configuração sem códigos nem segredos. Um resultado positivo confirma a igualdade das URLs. Teste o login completo para conferir o servidor.

Com mais de um cliente, busque pelo domínio e alterne entre **Teste** e **Produção**. O filtro também é aplicado aos últimos 30 eventos disponíveis. Se uma atualização falhar, a lista anterior fica marcada como desatualizada. Selecione **Atualizar** novamente antes de trocar o segredo, desativar o cliente ou testar a autorização.

O console traz **Como integrar** e um gerador de URL de autorização com PKCE S256. O gerador exibe `state`, `nonce` e `code_verifier` para inspeção. Abrir a URL envia o navegador ao callback cadastrado. Para testar o fluxo inteiro, inicie o login pelo Clube, que guarda os valores da própria tentativa e valida a resposta.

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

**Trocar segredo** no Developers gera outra credencial, cancela códigos e concessões anteriores e exige reiniciar o projeto com o novo segredo. **Desativar** bloqueia o cliente. A URL e o par projeto e ambiente continuam reservados. Para um novo cadastro, use outra URL e um par disponível. **Retirar acesso** na central afeta apenas a concessão pessoal.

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
    A[Academy] -->|OIDC e sessão| ID[Gateway TLS]
    C[Conf] -->|OIDC e sessão| ID
    D[Entrada Developers] -->|OIDC| ID
    ID -->|OIDC e Inertia| S[Laravel para Rust]
    S --> APP[panel-app]
    S --> ADM[panel-admin]
    APP --> DOM[accounts e identity]
    ADM --> OPS[identity-admin]
    OPS --> DOM
    DOM --> P[(PostgreSQL)]
    DOM -->|integration-he4rt| IPC[Socket privado]
    IPC --> OP[Emissor Rust]
    ID --> OP
    ID --> U[UserInfo x2]
    U -->|JWKS por HTTPS| ID
    OP --> P
    U --> P
```

### O que roda em Rust

O servidor monta os painéis existentes com `HE4RT_ID=true`. O starter comum mantém o fluxo de equipes. Os recursos de identidade usam as APIs documentadas na versão instalada do Laravel para Rust. Para localizar essas páginas no ambiente de desenvolvimento, rode `node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs`.

| Parte | Responsabilidade e recursos usados |
| --- | --- |
| [accounts](../../crates/domains/accounts/src/) | Autenticação, política de administração, versões da sessão, suspensão e revogação. Transações combinam mudanças de estado e remoção de sessões. |
| [identity](../../crates/domains/identity/src/) | Modelos dos clientes e da atividade, política de titularidade, consultas tipadas e ações de provisionamento, revisão e revogação. |
| [identity-admin](../../crates/domains/identity-admin/src/) | Orquestra mudanças administrativas e grava a auditoria. Para uma rotação externa, distingue a solicitação da confirmação. |
| [integration-he4rt](../../crates/integrations/integration-he4rt/src/) | Provedor de serviço, configuração e mensagens tipadas por socket Unix. O painel não recebe a chave privada. |
| [panel-app](../../crates/panels/panel-app/src/features/) | Conta, dispositivos, conexões e Developers sob a mesma sessão. Validação de entrada, políticas, limites de frequência e formulários Inertia. Credenciais novas saem em flash de uso único. |
| [panel-admin](../../crates/panels/panel-admin/src/features/identity/) | Rotas administrativas protegidas, busca, paginação e confirmações de operações. |
| [notifications](../../crates/infrastructure/notifications/src/mail/local.rs) | Transporte de e-mail local do Laravel. O piloto usa fila síncrona e grava as mensagens no diretório protegido. |
| [Emissor e UserInfo](../issuer/README.md) | Workspace Rust independente para códigos, tokens, concessões e verificação do estado de clientes, contas e sessões. |

### Limites entre processos

O [gateway Rust](../issuer/src/bin/gateway/) termina TLS, publica descoberta e JWKS, distribui as chaves e encaminha uma lista explícita de rotas ao Laravel. As [rotas internas](../../src/routes/identity.rs) usam uma credencial de serviço criada a cada inicialização. O [painel](../../crates/panels/panel-app/src/features/account/consent/) lê a sessão diretamente. O [domínio](../../crates/domains/identity/src/authorization.rs) vincula cada tentativa ao navegador e à conta. O emissor consome a tentativa no PostgreSQL na mesma transação que gera o código.

A retirada bloqueia a linha do cliente durante a operação e remove a concessão daquela conta, os códigos, os acessos e as tentativas vinculadas ao par. O registro da retirada e a atividade fazem parte da mesma transação. O próximo login exige consentimento. Uma confirmação antiga contém a geração anterior da concessão e não retira um novo acesso. Sessões já criadas nos produtos seguem a [política de encerramento](../issuer/README.md#encerrar-uma-sessão-remota).

[Academy e Conf](../products/README.md) e a página de entrada do Developers usam Node. Para executar só o ID, pare o ambiente e use `HE4RT_DEMOS=0 ./scripts/he4rt-id up`. O build ainda usa Node. O console nativo fica em `/app/developers`. Para os testes do navegador, pare o serviço e use `./scripts/he4rt-id start` com as demonstrações habilitadas.

- **Atualização de instalações antigas.** Execute `./scripts/he4rt-id down`, preserve uma cópia consistente do diretório privado e do volume PostgreSQL e execute `./scripts/he4rt-id up`. A [importação](../issuer/src/bin/gateway/legacy.rs) abre `registry.sqlite` somente para leitura e recupera clientes ausentes, retiradas e os últimos 30 dias de atividade com cliente identificado. Um marcador no PostgreSQL evita repetir a importação. O arquivo original fica preservado. Reinicie os logins que estavam em andamento no SQLite. Tentativas novas sobrevivem ao reinício dentro do prazo. Para voltar à versão anterior, interrompa a emissão e reconcilie as retiradas feitas depois da atualização antes de reabrir o serviço.
- **Estado.** Use sempre o mesmo `HE4RT_HOME`. O padrão é `~/.local/state/he4rt-id`. O caminho determina a unidade e o volume PostgreSQL. O diretório contém credenciais, chaves de assinatura e mensagens de recuperação. A chave local fica em arquivo, sem KMS. Não publique esses dados.
- **Prazos.** A tentativa dura cinco minutos. O código vale 60 segundos e os tokens valem cinco minutos. A rotação conserva chaves públicas anteriores por 15 minutos. O UserInfo usa cache de chaves de 20 segundos e consulta a concessão persistida a cada chamada. Os produtos mantêm sessões locais por duas horas. Os eventos de acesso com mais de 30 dias são limpos na próxima gravação. A auditoria administrativa tem armazenamento separado.

## Verificação e limites

```bash
./scripts/he4rt-id test
cargo test --workspace --locked
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo fmt --all --check
npm run types:check
npm run design:check
npm run build
(cd apps/issuer && cargo build --locked && cargo test --locked && node tests/flow.mjs)
```

O comando do piloto executa os testes Node e quatro cenários no Chromium. [Conta e SSO](test/browser.mjs) também verifica a recuperação em modo somente senha. [Developers](test/developers.mjs) testa um conector externo, troca de código, consentimento e as duas réplicas após revogação. Também verifica que uma aba antiga não concede acesso depois da retirada e que um novo consentimento mantém o token antigo inválido. [Sessões](test/sessions.mjs) usa dois perfis de navegador para distinguir revogação individual e global. [Admin](test/admin.mjs) verifica as políticas, o isolamento de titulares, o PKCE, o segredo de uso único, a auditoria e as chaves. O intervalo de suspensão mede a primeira recusa observada localmente após a confirmação. Não é uma garantia de latência.

O [plano de evolução](../../docs/research/4-step/roadmap.md) e as [duas rodadas de revisão](../../docs/research/4-step/review-rounds.md) separam o que já foi exercitado no piloto das condições para a próxima integração.

O [relatório histórico do EXP-008](../../docs/research/3-step/experiments/EXP-008/README.md) distingue a demonstração local das condições para operar com pessoas reais. Antes de qualquer abertura, tratar os [alertas transitivos](../issuer/DEPENDENCIES.md), revisar isolamento, recuperação de conta, abuso, custódia das chaves, correlação entre clientes e suspensão de sessões, ensaiar restauração e executar a suíte de conformidade aplicável.

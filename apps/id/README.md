# He4rt ID local

Uma conta dá acesso a três aplicações. O ID informa quem entrou. Cada produto concede suas próprias permissões e mantém sua sessão. Use **contas fictícias**, uma senha exclusiva de teste e, se o segundo fator estiver ativo, um autenticador TOTP. O piloto não oferece recuperação de conta.

## Experimentar no navegador

| Onde abrir | O que fazer |
| --- | --- |
| [He4rt ID](https://id.he4rt.localhost:19443/) | Criar conta, conferir atividade e retirar acessos |
| [Academy](https://academy.he4rt.localhost:19101/) | Marcar uma aula e testar a sala de instrutores |
| [Conf](https://conf.he4rt.localhost:19102/) | Entrar com a mesma identidade e escolher palestras favoritas |
| [Developers](https://developers.he4rt.localhost:19103/) | Cadastrar um app web, trocar o segredo ou desativar o cliente |

1. Na Academy, clique em **Entrar com He4rt ID** e depois em **Criar conta**. Use um endereço como `aluna@example.test`. É possível começar também na página inicial do ID.
2. Com 2FA ativo, selecione **Configurar autenticador**, adicione a conta ao seu autenticador e confirme o código. No modo **Teste local · Somente senha**, pule essa etapa. O cadastro iniciado pela Academy volta ao curso automaticamente. O cadastro direto abre a central.
3. Na Academy, clique em **Testar como instrutor** e abra a sala. Essa troca de papel existe só na demonstração. Abra a Conf no mesmo perfil de navegador e clique em **Entrar com He4rt ID**. Você entra como participante, sem outra senha. Se já havia aberto a tela de login em uma segunda aba, recarregue essa aba.
4. Saia da Academy e confira que a Conf continua aberta. Volte à Academy por SSO. Na [central](https://id.he4rt.localhost:19443/app), retire o acesso da Academy. No próximo login ela terá de solicitar sua autorização. **Retirar acesso ou sair do ID preserva as sessões locais já abertas.**

## Iniciar e parar

Execute na raiz deste repositório em Linux com Bash, systemd de usuário, Docker local por socket Unix, Rust 1.99, Node.js 26, npm, OpenSSL e rsync. A primeira compilação requer rede. Use Chromium e uma CA local do mkcert já configurada e confiável pelo navegador antes da primeira execução. O script não instala raízes no sistema.

```bash
./scripts/he4rt-id up
./scripts/he4rt-id status
```

O comando `up` prepara um PostgreSQL 17 dedicado, compila o starter e o emissor, instala as dependências das demonstrações e inicia uma unidade transitória de usuário. Com a unidade ativa ele mostra o estado atual. O build das páginas de conta usa uma cópia temporária, sem o arquivo `.env` do desenvolvedor. As quatro origens atendem em loopback e o processo de contas usa a porta interna 19440. Os domínios públicos da He4rt permanecem inalterados.

| Comando após `./scripts/he4rt-id` | Efeito |
| --- | --- |
| `logs` | Mostra entradas recentes da unidade local. Mantenha os registros privados. |
| `down` | Para a unidade e o banco, preservando os dados. |
| `start` | Retoma a última compilação, inclusive após reiniciar o computador. |
| `down` seguido de `up` | Recompila a partir desta branch e inicia os serviços. |
| `rotate` | Publica uma chave, atualiza as duas réplicas de UserInfo e então ativa a assinatura. |
| `test` | Executa os testes Node e duas jornadas completas. Cria contas sintéticas, cadastra e desativa um cliente e gira a chave local. |

Sem mkcert configurado, o script gera um certificado temporário autoassinado. Se o navegador recusar o certificado, configure a confiança local do mkcert, pare a unidade, mova somente `tls.key`, `tls.pem` e `ca.pem` do diretório de estado para uma pasta privada e execute `start`. Os testes exigem TLS válido. Se necessário, defina `CHROMIUM_PATH` com o caminho do Chromium. Em máquinas sem resolução automática de subdomínios de localhost, associe os quatro nomes acima a `127.0.0.1` no resolvedor local.

## Testar sem segundo fator

Uma instalação nova exige 2FA. Para testar somente com senha, execute `./scripts/he4rt-id 2fa off`. O comando reinicia a unidade se ela estiver ativa. A opção persiste no arquivo `local-password-only` do diretório de estado privado, inclusive após recompilar. Confira `passwordOnly` em `./scripts/he4rt-id status`. A suíte de navegador segue o modo selecionado.

Para voltar a exigir o autenticador, execute `./scripts/he4rt-id 2fa on`. Os autenticadores cadastrados são preservados. O modo somente senha aceita a hora do login da conta como `auth_time` para o ID. Pedidos de nova autenticação continuam exigindo senha. A exceção depende de `HE4RT_ID=true`, `HE4RT_ID_LOCAL_PASSWORD_ONLY=true` e ambiente Laravel local ou de testes. O starter padrão continua com sua própria política.

## Conectar outro backend

1. Entre em Developers e registre um nome e uma única URL de retorno HTTPS canônica, por exemplo `https://clube.localhost:19990/callback`. O cliente deve atender nessa URL. O cadastro não cria o servidor nem seu certificado. Use um host próprio, sem credenciais, parâmetros ou fragmento.
2. Guarde o `client_id` e o segredo diretamente no backend. O console exibe o segredo uma vez. Se ele for perdido, use **Trocar segredo**. A troca cancela códigos e concessões anteriores.
3. O operador local usa `./scripts/he4rt-id pending` e confere o identificador do publicador, o nome e o controle do domínio por um canal independente. Após a revisão, executa `./scripts/he4rt-id approve CLIENT_ID` com o valor listado. A aprovação usa um socket Unix privado. O piloto não automatiza a comprovação de domínio.
4. Use a [configuração OpenID](https://id.he4rt.localhost:19443/.well-known/openid-configuration) e o [cliente de referência](../products/oidc.mjs). O exemplo usa `/callback`, um transporte limitado à origem local e `openid-client`. Para Node, indique o arquivo público `ca.pem` em `NODE_EXTRA_CA_CERTS` antes de iniciar o processo.
5. Guarde `state`, `nonce` e o verificador PKCE no servidor por tentativa, vinculados ao navegador. Peça `response_type=code`, `scope=openid` e PKCE S256. Valide o retorno e troque o código no backend usando `client_secret_basic`, a mesma URL e o verificador. Confira assinatura, emissor, audiência, validade e nonce do ID token. Compare o sujeito do UserInfo e crie uma sessão própria vinculada a `(iss, sub)`. O [servidor dos produtos](../products/server.mjs) implementa essa sequência.

O sujeito é um UUID público estável por conta. Clientes distintos conseguem correlacioná-lo. O ID não envia nome, e-mail, equipe ou roles aos produtos. O primeiro acesso de um cliente externo exige consentimento. Clientes internos são pré-aprovados e voltam a pedir autorização após a retirada. O perfil aceita `prompt=none`, `login` ou `consent` individualmente e `max_age` em segundos. Não há refresh token, registro dinâmico por API ou integração de SPA sem backend.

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

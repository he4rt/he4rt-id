# Academy e Conf · aplicações de demonstração

Os dois produtos executam o mesmo servidor Node em processos separados. Cada um tem seu próprio segredo, retorno HTTPS, cookie de sessão restrito ao host e arquivo SQLite. A Academy guarda aulas concluídas e permite simular a troca de papel. A Conf guarda somente suas palestras favoritas e o papel de participante.

Para criar outro projeto, siga o [passo a passo do Clube](../id/README.md#criar-um-projeto-independente). Ele usa [o mesmo conector OIDC](oidc.mjs) e recebe credenciais próprias no Developers.

## Usar com o He4rt ID

Na raiz do projeto, inicie o ambiente com `./scripts/he4rt-id up`. O script prepara o banco central, as origens nominais de loopback, os certificados locais e os clientes.

1. Entre na [Academy](https://academy.he4rt.localhost:19101/). Marque uma aula e escolha **Testar como instrutor**. A sala de instrutores fica disponível somente para esse papel.
2. Abra a [Conf](https://conf.he4rt.localhost:19102/) pelo cabeçalho. Use a sessão existente, confirme o papel de participante e salve uma palestra.
3. Saia da Academy. A sessão da Conf continua ativa. Ao voltar à Academy com a mesma identidade, o papel e o progresso permanecem.
4. Nas opções de autenticação, experimente uma nova prova, a confirmação imediata, a revisão da autorização e o retorno silencioso.

A alteração do próprio papel é exclusiva desta simulação e deve ficar fora de aplicações reais. Cada produto verifica suas próprias permissões no servidor.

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

A tentativa de cinco minutos tem state, nonce e verifier próprios. O cookie de cada tentativa liga a resposta ao navegador e permite mais de uma aba. O único retorno aceito é `/callback` em ORIGIN. O cliente exige S256, Basic, RS256, audiência única, emissor exato e UserInfo mínimo com o mesmo sujeito do ID token. O conjunto de chaves públicas é consultado por HTTPS e mantido por vinte segundos. Um identificador de chave desconhecido provoca nova consulta.

Após a troca, o produto mantém uma sessão local de até duas horas vinculada a `(iss, sub)`. O banco guarda o hash do cookie de sessão e uma referência opaca `he4rt_session`, exclusiva dos clientes internos. O backend envia essa referência e o sujeito ao `POST /session/check` do ID com Basic, sem encaminhar cookies. Ele consulta o estado em toda leitura e escrita autenticada, exceto na saída local. Se a consulta falhar, o produto responde 503 sem exibir dados privados ou executar a operação. O Clube mantém o contrato OIDC público e gerencia suas próprias sessões.

Sair da sessão central atual impede novo SSO silencioso. A saída local encerra somente a sessão do produto. A saída global ou a suspensão da conta invalida sessões internas na próxima consulta, inclusive após uma reativação posterior. A primeira inicialização com esta versão atualiza o SQLite e exige novo login de sessões anteriores sem referência central. O progresso e os papéis locais permanecem vinculados ao mesmo sujeito.

## Testes isolados

Com Node 26 e OpenSSL, execute na raiz do projeto.

```bash
npm ci --prefix apps/products --ignore-scripts
npm test --prefix apps/products
```

Os testes usam um provedor OIDC controlado, certificados e bancos temporários, dois processos em portas efêmeras e chamadas HTTPS com validação de certificado. As recusas de nonce, audiência, assinatura, sujeito, idade e dados excedentes são intencionais. O teste também verifica a troca de chaves, a expiração de sessão e a independência entre aplicações.

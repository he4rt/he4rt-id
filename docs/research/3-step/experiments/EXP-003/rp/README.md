# EXP-003 · clientes web independentes

Dois servidores Node com estado separado representam Academy e Conf. Cada cliente inicia seu próprio fluxo e usa `openid-client` 6.9.1 com validação de assinatura habilitada. A segunda validação via `jose` 6.3.1 compara a audiência correta e a do outro cliente sobre o mesmo ID token. Os dois testes usam chaves obtidas do JWKS publicado pelo emissor.

## Reprodução

1. Use Node 26, npm 11 e Chromium. O teste usa `/usr/bin/chromium` por padrão. A variável `CHROMIUM` permite indicar outro executável.
2. Neste diretório, instale o lockfile com `npm ci --ignore-scripts --no-fund --no-audit`.
3. Inicie o ensaio pelo [laboratório EXP-003](../README.md). O controlador inicia o emissor e executa `node run.mjs` com a CA local e os dois segredos efêmeros. Não grave esses valores.
4. Sucesso exige saída zero. A primeira falha interrompe a sequência e identifica a etapa, sem imprimir respostas ou tokens. Ao terminar, o processo fecha os servidores e o navegador. Remova `node_modules` se desejar descartar as dependências.

## O que observar

| Etapa | Critério |
| --- | --- |
| Duas abas | Uma tentativa por produto. A Academy espera pelo segundo fator simulado enquanto a Conf inicia login. Concluir a primeira abre somente a Academy. A segunda conserva seu destino. |
| Retorno | Discovery e JWKS vêm de HTTPS local. A troca usa Basic e PKCE S256, valida estado e nonce. O UserInfo retorna só o sujeito esperado. A mesma identidade recebe audiências diferentes. |
| Políticas | A mudança de instrutor para aluno na Academy preserva o papel de participante na Conf. Encerrar a sessão da Conf preserva a sessão da Academy. |
| Recusas | Estado divergente, recusa de consentimento, verificador incorreto e nonce inesperado não abrem sessão. A biblioteca do cliente valida o erro do provedor. |
| SSO e saída | A Conf volta sem interação com o ID. Após a saída central as sessões locais persistem. Nova tentativa silenciosa, após sair da Conf, recebe `login_required`. |

## Limites

As credenciais, decisões e sessões são sintéticas. O teste cobre o contrato entre backends e navegador. O cadastro e MFA reais do Sycorax, expiração entre instâncias, persistência e isolamento de subdomínios continuam pendentes. Os dois clientes usam HTTP em `127.0.0.1` nas portas 19101 e 19102. Cookies distinguem nomes, mas não portas. Cada cliente mantém uma tentativa por navegador. A prova não cobre duas abas simultâneas do mesmo produto. Só o contexto descartável do Chromium aceita o certificado de laboratório sem validação normal. As requisições OIDC no Node usam a CA do ensaio.

## Execução observada em 21/12/2026

Com Node 26.13.1, npm 11.20.0 e Chromium 159.0.8154.112, o ensaio via `bash run.sh` no diretório pai terminou com código zero. A execução inicial reaproveitou a compilação Cargo. Os processos, perfis de navegador, identificadores de sessão, segredos de cliente e chaves foram recriados. O servidor Rust validou o verificador PKCE, o cliente Node rejeitou o nonce incorreto e o verificador JOSE recusou a audiência trocada. A fixture de interação decidiu a recusa e o retorno silencioso sem sessão.

```text
OK duas tentativas, Discovery, S256, Basic, nonce, JWKS, audiência e UserInfo
OK isolamento da permissão e da sessão local
OK state divergente recusado
OK access_denied
OK invalid_grant
OK nonce recusado
OK SSO, saída central preserva sessões locais e impede login silencioso
```

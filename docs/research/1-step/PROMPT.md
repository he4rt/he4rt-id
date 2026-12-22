# Prompt · fase 1 · Fundamentos e requisitos

Execute a fase 1 da pesquisa do He4rt ID. Leia `docs/research/README.md` e `docs/research/1-step/README.md`. Siga as regras comuns de execução, revisão e commits. Retome do último registro e confira os insumos antes de alterar o estado da fase.

## Pergunta

Quais garantias o He4rt ID deve oferecer para que dois produtos reconheçam a mesma pessoa e decidam seu acesso de forma independente?

## Investigação

1. Delimite o piloto em `scope.md`. Comece com dois clientes web confidenciais, cadastro central sem equipe e login único. Trate o fluxo de terceiros como cenário de expansão. Registre o que muda quando o dono do cliente é externo.
2. Defina os papéis de pessoa, navegador, cliente, relying party, servidor de autorização, provedor OpenID, servidor de recursos e provedor externo. Mostre onde dois papéis podem pertencer ao mesmo serviço. Identifique quem guarda cada sessão, credencial, concessão e perfil.
3. Consulte os textos oficiais e verifique erratas, atualizações e aplicabilidade. Comece por [OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749), [PKCE](https://www.rfc-editor.org/rfc/rfc7636), [práticas de segurança OAuth](https://www.rfc-editor.org/rfc/rfc9700), [OIDC Core](https://openid.net/specs/openid-connect-core-1_0.html) e [Discovery](https://openid.net/specs/openid-connect-discovery-1_0.html). Siga as referências pertinentes para JWT, JOSE, JWKS, revogação e logout.
4. Em `authentication-flows.md`, desenhe sequências Mermaid para cadastro direto, primeiro acesso por cliente, SSO, consentimento externo recusado e encerramento de sessão. Indique fronteiras de confiança, origem dos dados, retornos permitidos e efeitos de uma falha. Inclua o fluxo que passa por MFA.
5. Modele o ciclo do código de autorização e das sessões central e locais. Distinga ID token, access token e cookie. Identifique como vincular `iss` e `sub`, quais atributos podem mudar e o que exige nova autenticação. Trate explicitamente `state`, `nonce`, `prompt`, `max_age` e `auth_time`.
6. Mapeie riscos defensivos por fronteira. Inclua reuso de código, confusão de audiência, perda de contexto entre abas, exposição indevida de atributos e acesso residual. Descreva o controle esperado e como comprovar sua eficácia em laboratório.

## Matriz de requisitos

Crie `requirements-matrix.md` com uma linha por propriedade testável.

| ID | Cenário e condição | Garantia | Fonte e seção | Força normativa | Decisão local e prioridade | Responsável | Teste e resultado esperado |
| --- | --- | --- | --- | --- | --- | --- | --- |

Separe MUST, SHOULD e MAY da decisão da He4rt. Preserve as condições de aplicação de cada regra. Por exemplo, investigue a diferença entre suportar PKCE no servidor e exigir S256 em todo cliente do piloto.

## Revisão e passagem para a fase 2

Peça ao revisor que escolha um login bem-sucedido e uma recusa. Ele deve rastrear cada decisão até a norma ou política correspondente. Em `conclusions.md`, liste requisitos eliminatórios, perguntas pendentes e os identificadores que cada implementação deverá cobrir. Não selecione bibliotecas nesta fase.

## Encerramento

Confira o critério de saída no README desta fase. Atualize o registro local e o índice geral. Entregue um resumo executivo com links para as evidências, incertezas restantes e a próxima ação. Se a solicitação era apenas para esta fase, encerre aqui.

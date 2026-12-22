# Qual identidade a He4rt precisa garantir?

[Registro da fase](README.md) · [Requisitos verificáveis](requirements-matrix.md) · [Fluxos](authentication-flows.md)

**Decisão existente.** O He4rt ID autentica a pessoa. Cada produto decide que ações ela pode executar e quais equipes pode acessar. Uma alteração de papel na Academy afeta apenas a Academy. A conta do ID continua válida quando alguém deixa a Conf.

## Cenário que decide o piloto

Uma pessoa sem equipe começa pelo botão de cadastro da Academy. Depois de comprovar a identidade, ela volta à transação da Academy. Pode entrar na Conf pelo mesmo navegador sem informar a senha outra vez, se a política de autenticação permitir. A Conf exige um novo código para seu próprio cliente e consulta suas próprias regras. Publicar cursos na Academy não habilita a publicação de palestras.

**Hipóteses de trabalho.** Dois clientes web confidenciais com backend e retornos HTTPS cadastrados manualmente. Emissor proposto `https://id.he4rt.dev`. Fluxo Authorization Code, PKCE S256 obrigatório, autenticação do cliente por `client_secret_basic`, escopo `openid`, ID token assinado, UserInfo mínimo e descoberta de metadados. Somente o backend recebe os tokens na troca. Começar com sujeito público opaco e estável dentro do piloto para testar a continuidade entre produtos. Reavaliar o custo de correlação antes de abrir o ecossistema.

**Expansão.** Ao admitir terceiros, validar propriedade e retornos, identificar o publicador e permitir consentir, recusar e retirar o acesso. Distinguir escopos permitidos ao cliente daqueles concedidos pela pessoa. Examinar identificadores por setor antes de definir o contrato público. O mesmo usuário pode receber valores diferentes de `sub` em setores diferentes. Não migrar contas por coincidência de e-mail.

**Adiado.** Cadastro dinâmico de clientes, refresh tokens, login corporativo, vinculação social automática, dispositivos, SDKs próprios e logout coordenado. Incluir no escopo apenas se um requisito demonstrar a necessidade. A proposta de retirada de uma concessão não implica apagar dados já transferidos.

## Participantes e dados

Terminologia de [OAuth 2.0 §§1.1 e 2.1](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.1) e [OIDC Core §1.2](https://openid.net/specs/openid-connect-core-1_0.html#Terminology). A distribuição abaixo é uma proposta da He4rt.

| Participante | Papel e responsabilidade | Estado sob seu controle |
| --- | --- | --- |
| Pessoa | Titular dos dados, End-User e Resource Owner neste cenário. Decide se concede acesso. | Meios de autenticação sob seu controle |
| Navegador | Transporta redirecionamentos entre origens. Não decide qual conta possui acesso. | Cookies restritos ao respectivo host |
| Backend da Academy ou Conf | Cliente OAuth e Relying Party (RP) OIDC. Valida a resposta e aplica a política local. | Segredo do cliente, tentativa com state, nonce e verifier, vínculo por emissor e sujeito, sessão local, perfil de produto |
| He4rt ID | Authorization Server (AS) e OpenID Provider (OP). Liga a autenticação da conta à concessão e à emissão. | Conta e perfil central, credenciais protegidas, sessão SSO, registro dos clientes, códigos, concessões e chaves |
| UserInfo | Resource Server sob controle do ID. Aceita access token destinado ao recurso e limita a resposta ao autorizado. | Vista filtrada dos atributos centrais |
| Provedor externo futuro | Autentica contra seu próprio cadastro. Nessa relação, a He4rt assume o papel de cliente. | Credenciais externas. O ID conserva o vínculo confirmado com a conta local |

## Contratos que atravessam a fronteira

O cookie comprova uma sessão local ao serviço que o emitiu. O ID token relata um evento de autenticação à audiência indicada. O access token autoriza acesso a um recurso. Nenhum deles atribui roles de negócio entre produtos. Um bloqueio local deve prevalecer após novo login.

O serviço preserva seis vínculos na mesma tentativa — navegador, cliente, retorno, prova PKCE, pessoa autenticada e escopos autorizados. Antes de emitir, verifica a validade dessa tentativa e do segundo fator. Após a troca, o RP verifica a assinatura e o contexto da resposta antes de associar a conta. O par [emissor e sujeito](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability) é a chave externa. Nome, foto, e-mail e username podem mudar.

O piloto precisa distinguir a saída de um produto, o fim da sessão central e a suspensão da identidade. Falta definir quanto acesso local ainda é aceitável após uma suspensão. Antes de definir o prazo, medir o comportamento com sessões curtas em laboratório.
